import { useMemo } from "react";
import { useRows } from "../data/data";
import type { OwnedItemTable } from "../rules/rules";
import { usePublications } from "./usePublications";

export function useItemsInView<Table extends OwnedItemTable>(
  table: Table,
  memberId: string,
) {
  const publications = usePublications();
  const items = useRows(table);
  return useMemo(
    () => publications.inViewOf(items, memberId),
    [publications, items, memberId],
  );
}
