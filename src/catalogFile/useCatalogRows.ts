import { useMemo } from "react";
import { useItemsInView } from "../commands/commands";
import { useRows } from "../data/data";
import type { CatalogRows } from "./catalogFileContent";

export function useCatalogRows(memberId: string): CatalogRows {
  const categories = useRows("categories");
  const achievements = useRows("achievements");
  const deeds = useItemsInView("deeds", memberId);
  const rewards = useItemsInView("rewards", memberId);
  return useMemo(() => ({ categories, achievements, deeds, rewards }), [categories, achievements, deeds, rewards]);
}
