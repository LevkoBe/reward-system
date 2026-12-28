import { useMemo } from "react";
import { useRows } from "../data/data";
import type { OwnedItem, Publications } from "../derived/derived";
import type { OwnedItemTable } from "../rules/rules";
import { usePublications } from "./usePublications";

function listedTo<Item extends OwnedItem>(table: OwnedItemTable, items: readonly Item[], publications: Publications, memberId: string): Item[] {
  return table === "deeds" ? items.filter((item) => !item.archived) : publications.inViewOf(items, memberId);
}

export function useItemsInView<Table extends OwnedItemTable>(
  table: Table,
  memberId: string,
) {
  const publications = usePublications();
  const items = useRows(table);
  return useMemo(
    () => listedTo(table, items, publications, memberId),
    [table, publications, items, memberId],
  );
}
