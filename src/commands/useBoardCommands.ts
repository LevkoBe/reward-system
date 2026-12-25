import type { DragItem } from "@levkobe/c7one-dev/dnd";
import { useRows, useTable } from "../data/data";
import { catalogDropUpdates, type CatalogNode } from "../derived/derived";

export type CatalogItemTable = "deeds" | "rewards";

function catalogNodeOf(dragItem: DragItem): CatalogNode | undefined {
  const { kind, id } = dragItem.data ?? {};
  if (kind !== "category" && kind !== "item") return undefined;
  return typeof id === "string" ? { kind, id } : undefined;
}

export function useCatalogDrop(itemTable: CatalogItemTable) {
  const categoryRows = useRows("categories");
  const itemRows = useRows(itemTable);
  const categories = useTable("categories");
  const items = useTable(itemTable);
  return (draggedItem: DragItem, targetItem: DragItem) => {
    const dragged = catalogNodeOf(draggedItem);
    const target = catalogNodeOf(targetItem);
    if (!dragged || !target) return;
    for (const { kind, id, patch } of catalogDropUpdates(dragged, target, {
      categories: categoryRows,
      items: itemRows,
    })) {
      if (kind === "category") categories.update(id, patch);
      else items.update(id, patch);
    }
  };
}
