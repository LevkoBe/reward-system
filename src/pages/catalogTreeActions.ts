import { useCallback, useMemo } from "react";
import { Hourglass, Minus, Pencil, Plus, type LucideIcon } from "lucide-react";
import type { Entries, StepDelta } from "@levkobe/c7one-dev";
import type { TreeAmount, TreeItem, TreeLeaf } from "@levkobe/c7one-dev/graph";
import { useRows } from "../data/data";
import { catalogItemFilter, categoryIdOf, type CatalogItem, type CatalogLeaf } from "../derived/derived";
import { useI18n } from "../i18n/i18n";
import type { Side } from "../rules/rules";
import type { CatalogView } from "./catalogView";
import type { CategoryEditorSubject } from "./CategoryEditorDialog";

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
  extraEntriesOf?: (row: Row) => Entries;
  onCategoryEdit: (subject: CategoryEditorSubject) => void;
}

export function useCatalogTreeAmounts(countName: string, countLabel: string, countIcon: LucideIcon): TreeAmount[] {
  const { t } = useI18n();
  return [
    { name: countName, label: countLabel, icon: countIcon },
    { name: "pending", type: "change", label: t("earn.pending"), icon: Hourglass },
  ];
}

export function useCategoryEntries(onCategoryEdit: (subject: CategoryEditorSubject) => void) {
  const { t } = useI18n();
  return (categoryId: string): Entries => [
    { label: t("catalog.edit.categories"), onSelect: () => onCategoryEdit({ purpose: "edit", id: categoryId }) },
    { label: t("catalog.addSubcategory"), onSelect: () => onCategoryEdit({ purpose: "create", parentId: categoryId }) },
  ];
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

function separatedEntriesOf<Row>(row: Row, entriesOf: ((row: Row) => Entries) | undefined): Entries {
  return entriesOf ? [...entriesOf(row), "-"] : [];
}

function editEntriesOf<Row>(row: Row, edit: EditAction<Row> | undefined, open: (row: Row) => void): Entries {
  if (!edit || edit.isAllowed?.(row) === false) return [];
  return [{ label: edit.label, icon: Pencil, onSelect: () => open(row) }];
}

export function useCatalogTreeActions<Row>(rows: CatalogTreeRows<Row>) {
  const categoryEntries = useCategoryEntries(rows.onCategoryEdit);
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
      return row ? [...stepEntriesOf(row, rows.step), ...separatedEntriesOf(row, rows.extraEntriesOf), ...editEntriesOf(row, rows.edit, rows.open)] : [];
    },
  };
}
