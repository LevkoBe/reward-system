import { useMemo } from "react";
import { useItemsInView, useStoreDeeds } from "../commands/commands";
import { useRows } from "../data/data";
import { worksheetOf } from "../derived/derived";
import type { CatalogRows } from "./catalogFileContent";

export function useCatalogRows(memberId: string): CatalogRows {
  const categories = useRows("categories");
  const achievements = useItemsInView("achievements", memberId);
  const deedRows = useRows("deeds");
  const storeDeeds = useStoreDeeds(memberId);
  const rewards = useItemsInView("rewards", memberId);
  const deeds = useMemo(() => [...worksheetOf(deedRows, memberId), ...storeDeeds], [deedRows, memberId, storeDeeds]);
  return useMemo(() => ({ categories, achievements, deeds, rewards }), [categories, achievements, deeds, rewards]);
}
