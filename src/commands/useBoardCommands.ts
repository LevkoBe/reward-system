import type { DragItem } from "@levkobe/c7one-dev/dnd";
import { useRows, useTable, type Deed, type Idea } from "../data/data";
import {
  catalogDropUpdates,
  nextOrder,
  type CatalogNode,
} from "../derived/derived";
import type { PlannedBacklogColumn, PromotedKind } from "../rules/rules";
import {
  declineIdea,
  moveBacklogDeed,
  priceIdea,
  promote,
  type IdeaPrice,
} from "./boardCommands";

type CatalogItemTable = "deeds" | "rewards";

function catalogNodeOf(dragItem: DragItem): CatalogNode | undefined {
  const { kind, id } = dragItem.data ?? {};
  if (kind !== "category" && kind !== "item") return undefined;
  return typeof id === "string" ? { kind, id } : undefined;
}

export function useBacklogCommands() {
  const tables = { deeds: useTable("deeds") };
  return {
    moveBacklogDeed: (deed: Deed, toColumn: PlannedBacklogColumn) =>
      moveBacklogDeed(tables, deed, toColumn),
    promote: (deed: Deed, kind: PromotedKind) => promote(tables, deed, kind),
  };
}

export function useIdeaCommands() {
  const tables = { rewards: useTable("rewards"), reviews: useTable("reviews") };
  const rewardRows = useRows("rewards");
  return {
    priceIdea: (idea: Idea, price: IdeaPrice) =>
      priceIdea(tables, idea, price, nextOrder(rewardRows)),
    declineIdea: (idea: Idea) => declineIdea(tables, idea),
  };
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
