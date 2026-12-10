import { copyWithItemInsertedAt } from "@levkobe/c7one-dev";
import type { Category } from "../data/data";
import { isUnderCategory } from "./categoryChain";
import { byOrder, nextOrder } from "./catalogOrder";

type CatalogNodeKind = "category" | "item";

export type CatalogNode = {
  kind: CatalogNodeKind;
  id: string;
};

interface CatalogItemRow {
  id: string;
  categoryId?: string;
  order: number;
}

interface CatalogRowUpdate {
  kind: CatalogNodeKind;
  id: string;
  patch: { categoryId?: string; parentId?: string; order?: number };
}

interface CatalogRows {
  categories: readonly Category[];
  items: readonly CatalogItemRow[];
}

function itemsInCategoryExcept(
  categoryId: string | undefined,
  excludedId: string,
  items: readonly CatalogItemRow[],
): CatalogItemRow[] {
  return items.filter(
    (row) => row.categoryId === categoryId && row.id !== excludedId,
  );
}

function itemIntoCategory(
  item: CatalogItemRow,
  categoryId: string,
  rows: CatalogRows,
): CatalogRowUpdate[] {
  const siblings = itemsInCategoryExcept(categoryId, item.id, rows.items);
  return [
    {
      kind: "item",
      id: item.id,
      patch: { categoryId, order: nextOrder(siblings) },
    },
  ];
}

function itemBeforeItem(
  item: CatalogItemRow,
  target: CatalogItemRow,
  rows: CatalogRows,
): CatalogRowUpdate[] {
  const siblings = byOrder(
    itemsInCategoryExcept(target.categoryId, item.id, rows.items),
  );
  const targetIndex = siblings.findIndex((row) => row.id === target.id);
  return copyWithItemInsertedAt(siblings, item, targetIndex).flatMap(
    (row, order): CatalogRowUpdate[] => {
      const isMoved = row.id === item.id;
      if (!isMoved && row.order === order) return [];
      return [
        {
          kind: "item",
          id: row.id,
          patch: isMoved ? { categoryId: target.categoryId, order } : { order },
        },
      ];
    },
  );
}

function categoryIntoCategory(
  category: Category,
  parent: Category,
  rows: CatalogRows,
): CatalogRowUpdate[] {
  if (
    category.id === parent.id ||
    isUnderCategory(parent.id, category.id, rows.categories)
  )
    return [];
  const children = rows.categories.filter((row) => row.parentId === parent.id);
  return [
    {
      kind: "category",
      id: category.id,
      patch: { parentId: parent.id, order: nextOrder(children) },
    },
  ];
}

export function catalogDropUpdates(
  dragged: CatalogNode,
  target: CatalogNode,
  rows: CatalogRows,
): CatalogRowUpdate[] {
  const categoryOf = (id: string) =>
    rows.categories.find((category) => category.id === id);
  const itemOf = (id: string) => rows.items.find((item) => item.id === id);
  if (dragged.kind === "category") {
    const category = categoryOf(dragged.id);
    const parent =
      target.kind === "category" ? categoryOf(target.id) : undefined;
    return category && parent
      ? categoryIntoCategory(category, parent, rows)
      : [];
  }
  const item = itemOf(dragged.id);
  if (!item || item.id === target.id) return [];
  if (target.kind === "category")
    return itemIntoCategory(item, target.id, rows);
  const targetItem = itemOf(target.id);
  return targetItem ? itemBeforeItem(item, targetItem, rows) : [];
}
