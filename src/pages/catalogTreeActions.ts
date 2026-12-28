import { useCallback, useMemo } from "react";
import { FilePlus, FolderPlus, Hourglass, ListPlus, Minus, Pencil, Plus, Star, StarOff, Trash2, UserPlus, type LucideIcon } from "lucide-react";
import type { Entries, StepDelta } from "@levkobe/c7one-dev";
import type { TreeAmount, TreeItem, TreeLeaf, TreeNodePlace } from "@levkobe/c7one-dev/graph";
import { useRows, type Deed, type Reward } from "../data/data";
import {
  canChangeCategory,
  catalogItemFilter,
  categoryIdOf,
  isManagedBy,
  isMentor,
  type CatalogItem,
  type CatalogLeaf,
} from "../derived/derived";
import { useI18n } from "../i18n/i18n";
import { isSharedOrOwnedBy, type Side } from "../rules/rules";
import { useCurrentMember, useIsMentorView } from "../session/session";
import { itemTableBySide } from "./catalogFields";
import type { CategoryEditorSubject } from "./CategoryEditorDialog";
import type { CatalogView } from "./catalogView";

export interface NewItemPlace {
  categoryId?: string;
  ownerId?: string;
}

export interface CatalogNodeActions {
  side: Side;
  editCategory: (subject: CategoryEditorSubject) => void;
  createItemIn: (place: NewItemPlace) => void;
  addStepTo: (deed: Deed) => void;
  assign: (storeDeed: Deed) => void;
  removeItem: (item: Deed | Reward) => void;
  removeDeeds: (title: string, deeds: readonly Deed[]) => void;
  deleteCategory: (categoryId: string) => void;
  toggleStar: (deed: Deed) => void;
}

export interface StoreSectionBranch {
  kind: "section";
  value: string;
  label: string;
  ownerId?: string;
  deeds: readonly Deed[];
}

function isStoreSection<Item extends object>(item: Item): item is Item & StoreSectionBranch {
  return "kind" in item && item.kind === "section";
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

type CreationEntriesOf = (place: NewItemPlace) => Entries;

function useCreationEntries({ editCategory, createItemIn, side }: CatalogNodeActions): CreationEntriesOf {
  const { t } = useI18n();
  return (place) => [
    {
      label: t(place.categoryId === undefined ? "catalog.new.categories" : "catalog.addSubcategory"),
      icon: FolderPlus,
      onSelect: () => editCategory({ purpose: "create", parentId: place.categoryId }),
    },
    { label: t(`create.${itemTableBySide[side]}`), icon: FilePlus, onSelect: () => createItemIn(place) },
  ];
}

function useCategoryEntries({ editCategory, deleteCategory }: CatalogNodeActions, creationEntries: CreationEntriesOf, isMentorView: boolean) {
  const { t } = useI18n();
  const member = useCurrentMember();
  const categories = useRows("categories");
  return (categoryId: string, sectionOwnerId: string | undefined): Entries => {
    const category = categories.find((row) => row.id === categoryId);
    const canChange = member !== undefined && category !== undefined && canChangeCategory(category, member);
    const canCreateIn = isMentorView || isSharedOrOwnedBy(category?.ownerId, member?.id);
    const editEntries: Entries = canChange
      ? [{ label: t("catalog.edit.categories"), icon: Pencil, onSelect: () => editCategory({ purpose: "edit", id: categoryId }) }]
      : [];
    const deleteEntries: Entries = canChange && isMentorView
      ? ["-", { label: t("catalog.delete"), icon: Trash2, onSelect: () => deleteCategory(categoryId) }]
      : [];
    return [...editEntries, ...(canCreateIn ? creationEntries({ categoryId, ownerId: sectionOwnerId }) : []), ...deleteEntries];
  };
}

function useSectionEntries({ removeDeeds }: CatalogNodeActions, creationEntries: CreationEntriesOf, isMentorView: boolean) {
  const { t } = useI18n();
  return (section: StoreSectionBranch): Entries => {
    if (!isMentorView) return [];
    const entries = creationEntries({ ownerId: section.ownerId });
    if (section.ownerId !== undefined) return entries;
    return [
      ...entries,
      "-",
      { label: t("store.deleteSection"), icon: Trash2, onSelect: () => removeDeeds(section.label, section.deeds) },
    ];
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

function useStarEntries(toggleStar: (deed: Deed) => void) {
  const { t } = useI18n();
  return (deed: Deed): Entries => {
    if (deed.ownerId === undefined) return [];
    const isStarred = deed.starred === true;
    return [
      {
        label: t(isStarred ? "store.unstar" : "store.star"),
        icon: isStarred ? StarOff : Star,
        onSelect: () => toggleStar(deed),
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
      if (isMentor(member)) {
        entries.push({ label: t("store.assign"), icon: UserPlus, onSelect: () => nodeActions.assign(deed) });
        entries.push(...starEntries(deed));
      }
    }
    entries.push("-", { label: t("item.delete"), icon: Trash2, onSelect: () => nodeActions.removeItem(row) });
    return entries;
  };
}

export function useCatalogTreeActions<Row extends Deed | Reward>(rows: CatalogTreeRows<Row>) {
  const isMentorView = useIsMentorView();
  const creationEntries = useCreationEntries(rows.nodeActions);
  const categoryEntries = useCategoryEntries(rows.nodeActions, creationEntries, isMentorView);
  const sectionEntries = useSectionEntries(rows.nodeActions, creationEntries, isMentorView);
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
    nodeMenu: (item: TreeItem<CatalogLeaf>, { isRoot, ancestors }: TreeNodePlace<CatalogLeaf>): Entries => {
      if (isRoot) return creationEntries({});
      if (isStoreSection(item)) return sectionEntries(item);
      const categoryId = categoryIdOf(item);
      if (categoryId) return categoryEntries(categoryId, ancestors.find(isStoreSection)?.ownerId);
      const row = rowOf(item);
      if (!row) return [];
      return [...stepEntriesOf(row, rows.step), ...editEntriesOf(row, rows.edit, rows.open), ...managementEntries(row)];
    },
  };
}
