import { useMemo } from "react";
import { useRows } from "../data/data";
import { nonEmptyCategoryIds } from "../derived/derived";

export function useNonEmptyCategoryIds(): ReadonlySet<string> {
  const categories = useRows("categories");
  const deeds = useRows("deeds");
  const rewards = useRows("rewards");
  return useMemo(() => nonEmptyCategoryIds({ categories, deeds, rewards }), [categories, deeds, rewards]);
}
