import { useCallback, useMemo } from "react";
import { FilePlus, FolderPlus, Hourglass, ListPlus, Minus, Pencil, Plus, Star, StarOff, Trash2, UserPlus, type LucideIcon } from "lucide-react";
import type { Entries, StepDelta } from "@levkobe/c7one-dev";
import type { TreeAmount, TreeItem, TreeLeaf } from "@levkobe/c7one-dev/graph";
import { useRows, type Deed, type Reward } from "../data/data";
import {
  catalogItemFilter,
  categoryIdOf,
  isManagedBy,
  isMentor,
  isPublic,
  type CatalogItem,
  type CatalogLeaf,
} from "../derived/derived";
import { useI18n } from "../i18n/i18n";
import { useSourceDeedOf } from "../commands/commands";
import type { Side } from "../rules/rules";
import { useCurrentMember } from "../session/session";
import { itemTableBySide } from "./catalogFields";
import type { CategoryEditorSubject } from "./CategoryEditorDialog";
import type { CatalogView } from "./catalogView";

export interface CatalogNodeActions {
  side: Side;
  editCategory: (subject: CategoryEditorSubject) => void;
  createItemIn: (categoryId: string) => void;
  addStepTo: (deed: Deed) => void;
  assign: (storeDeed: Deed) => void;
  removeItem: (item: Deed | Reward) => void;
  deleteCategory: (categoryId: string) => void;
  toggleStar: (sourceDeed: Deed) => void;
}

interface StepAction<Row> {
  apply: (row: Row, delta: StepDelta) => void;
  upLabel: string;
  downLabel: string;
}

interface EditAction<Row> {
  label: string;
  isAllowed?: (row: Row) => boolean;
}

interface CatalogTreeRows<Row> {
  rowById: ReadonlyMap<string, Row>;
  open: (row: Row) => void;
  step?: StepAction<Row>;
  edit?: EditAction<Row>;
  nodeActions: CatalogNodeActions;
}

export function useCatalogTreeAmounts(countName: string, countLabel: string, countIcon: LucideIcon): TreeAmount[] {
  const { t } = useI18n();
  return [
    { name: countName, label: countLabel, icon: countIcon },
    { name: "pending", type: "change", label: t("earn.pending"), icon: Hourglass },
  ];
}

function useCategoryEntries(nodeActions: CatalogNodeActions) {
  const { t } = useI18n();
  const member = useCurrentMember();
  const { editCategory, createItemIn, deleteCategory, side } = nodeActions;
  return (categoryId: string): Entries => {
    const entries: Entries[number][] = [
      { label: t("catalog.edit.categories"), icon: Pencil, onSelect: () => editCategory({ purpose: "edit", id: categoryId }) },
      { label: t(`create.${itemTableBySide[side]}`), icon: FilePlus, onSelect: () => createItemIn(categoryId) },
      { label: t("catalog.addSubcategory"), icon: FolderPlus, onSelect: () => editCategory({ purpose: "create", parentId: categoryId }) },
    ];
    if (member && isMentor(member))
      entries.push("-", { label: t("catalog.delete"), icon: Trash2, onSelect: () => deleteCategory(categoryId) });
    return entries;
  };
}

function alwaysShown() {
  return true;
}

export function useCatalogLeafFilter<Row extends CatalogItem>(
  rowById: ReadonlyMap<string, Row>,
  view: CatalogView,
  side: Side,
  isRowShown: (row: Row) => boolean = alwaysShown,
) {
  const categories = useRows("categories");
  const isInView = useMemo(
    () => catalogItemFilter({ categoryIds: view.categoryIds, tags: view.tags }, categories, side),
    [view.categoryIds, view.tags, categories, side],
  );
  return useCallback(
    (item: TreeItem<CatalogLeaf>) => {
      if ("items" in item) return true;
      const row = rowById.get(item.value);
      return row !== undefined && isRowShown(row) && isInView(row);
    },
    [rowById, isRowShown, isInView],
  );
}

function stepEntriesOf<Row>(row: Row, step: StepAction<Row> | undefined): Entries {
  if (!step) return [];
  return [
    { label: step.upLabel, icon: Plus, onSelect: () => step.apply(row, 1) },
    { label: step.downLabel, icon: Minus, onSelect: () => step.apply(row, -1) },
    "-",
  ];
}

function editEntriesOf<Row>(row: Row, edit: EditAction<Row> | undefined, open: (row: Row) => void): Entries {
  if (!edit || edit.isAllowed?.(row) === false) return [];
  return [{ label: edit.label, icon: Pencil, onSelect: () => open(row) }];
}

function useStarEntries(toggleStar: (sourceDeed: Deed) => void) {
  const { t } = useI18n();
  const sourceDeedOf = useSourceDeedOf();
  return (storeEntry: Deed): Entries => {
    const sourceDeed = sourceDeedOf(storeEntry);
    if (!sourceDeed) return [];
    const isStarred = sourceDeed.starred === true;
    return [
      {
        label: t(isStarred ? "store.unstar" : "store.star"),
        icon: isStarred ? StarOff : Star,
        onSelect: () => toggleStar(sourceDeed),
      },
    ];
  };
}

function useManagementEntries(nodeActions: CatalogNodeActions) {
  const { t } = useI18n();
  const member = useCurrentMember();
  const isDeedTable = itemTableBySide[nodeActions.side] === "deeds";
  const starEntries = useStarEntries(nodeActions.toggleStar);
  return (row: Deed | Reward): Entries => {
    if (!member || !isManagedBy(row, member)) return [];
    const entries: Entries[number][] = [];
    if (isDeedTable) {
      const deed = row as Deed;
      entries.push({ label: t("plan.addStep"), icon: ListPlus, onSelect: () => nodeActions.addStepTo(deed) });
      if (isMentor(member) && isPublic(deed)) {
        entries.push({ label: t("store.assign"), icon: UserPlus, onSelect: () => nodeActions.assign(deed) });
        entries.push(...starEntries(deed));
      }
    }
    entries.push("-", { label: t("item.delete"), icon: Trash2, onSelect: () => nodeActions.removeItem(row) });
    return entries;
  };
}

export function useCatalogTreeActions<Row extends Deed | Reward>(rows: CatalogTreeRows<Row>) {
  const categoryEntries = useCategoryEntries(rows.nodeActions);
  const managementEntries = useManagementEntries(rows.nodeActions);
  const rowOf = (item: TreeItem<CatalogLeaf>) => ("items" in item ? undefined : rows.rowById.get(item.value));
  return {
    onStep: (leaf: TreeLeaf<CatalogLeaf>, delta: StepDelta) => {
      const row = rowOf(leaf);
      if (row) rows.step?.apply(row, delta);
    },
    onSelect: (item: TreeItem<CatalogLeaf>) => {
      const row = rowOf(item);
      if (row) rows.open(row);
    },
    nodeMenu: (item: TreeItem<CatalogLeaf>): Entries => {
      const categoryId = categoryIdOf(item);
      if (categoryId) return categoryEntries(categoryId);
      const row = rowOf(item);
      if (!row) return [];
      return [...stepEntriesOf(row, rows.step), ...editEntriesOf(row, rows.edit, rows.open), ...managementEntries(row)];
    },
  };
}
