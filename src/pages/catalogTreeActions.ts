import { Minus, Pencil, Plus } from "lucide-react";
import type { Entries, StepDelta } from "@levkobe/c7one-dev";
import type { TreeAmount, TreeItem, TreeLeaf } from "@levkobe/c7one-dev/graph";
import { categoryIdOf, type CatalogLeaf } from "../derived/derived";
import { useI18n } from "../i18n/i18n";
import type { CategoryEditorSubject } from "./CategoryEditorDialog";

interface QuickActionLabels {
  stepUp: string;
  stepDown: string;
  edit: string;
}

interface CatalogTreeRows<Row> {
  rowById: ReadonlyMap<string, Row>;
  step: (row: Row, delta: StepDelta) => void;
  open: (row: Row) => void;
  canEdit: (row: Row) => boolean;
  labels: QuickActionLabels;
  onCategoryEdit: (subject: CategoryEditorSubject) => void;
}

export function useCatalogTreeAmounts(countName: string, countLabel: string): TreeAmount[] {
  const { t } = useI18n();
  return [
    { name: countName, label: countLabel },
    { name: "pending", type: "change", label: t("earn.pending") },
  ];
}

export function useCategoryEntries(onCategoryEdit: (subject: CategoryEditorSubject) => void) {
  const { t } = useI18n();
  return (categoryId: string): Entries => [
    { label: t("catalog.edit.categories"), onSelect: () => onCategoryEdit({ purpose: "edit", id: categoryId }) },
    { label: t("catalog.addSubcategory"), onSelect: () => onCategoryEdit({ purpose: "create", parentId: categoryId }) },
  ];
}

function quickActionEntries<Row>(row: Row, { step, open, canEdit, labels }: CatalogTreeRows<Row>): Entries {
  const stepEntries = [
    { label: labels.stepUp, icon: Plus, onSelect: () => step(row, 1) },
    { label: labels.stepDown, icon: Minus, onSelect: () => step(row, -1) },
  ];
  return canEdit(row) ? [...stepEntries, "-", { label: labels.edit, icon: Pencil, onSelect: () => open(row) }] : stepEntries;
}

export function useCatalogTreeActions<Row>(rows: CatalogTreeRows<Row>) {
  const categoryEntries = useCategoryEntries(rows.onCategoryEdit);
  const rowOf = (item: TreeItem<CatalogLeaf>) => ("items" in item ? undefined : rows.rowById.get(item.value));
  return {
    onStep: (leaf: TreeLeaf<CatalogLeaf>, delta: StepDelta) => {
      const row = rowOf(leaf);
      if (row) rows.step(row, delta);
    },
    onSelect: (item: TreeItem<CatalogLeaf>) => {
      const row = rowOf(item);
      if (row) rows.open(row);
    },
    nodeMenu: (item: TreeItem<CatalogLeaf>): Entries => {
      const categoryId = categoryIdOf(item);
      if (categoryId) return categoryEntries(categoryId);
      const row = rowOf(item);
      return row ? quickActionEntries(row, rows) : [];
    },
  };
}
