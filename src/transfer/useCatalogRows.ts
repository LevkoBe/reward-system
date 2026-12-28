import { useMemo } from "react";
import { useItemsInView } from "../commands/commands";
import { useRows, type Achievement, type Category, type Deed, type Reward } from "../data/data";
import { commonDeedsOf, worksheetOf } from "../derived/derived";

export interface CatalogRowsInView {
  categories: readonly Category[];
  achievements: readonly Achievement[];
  ownDeeds: readonly Deed[];
  storeDeeds: readonly Deed[];
  rewards: readonly Reward[];
}

export function useCatalogRows(memberId: string): CatalogRowsInView {
  const categories = useRows("categories");
  const achievements = useItemsInView("achievements", memberId);
  const deeds = useRows("deeds");
  const storeDeeds = useMemo(() => commonDeedsOf(deeds), [deeds]);
  const rewardsInView = useItemsInView("rewards", memberId);
  const ownDeeds = useMemo(() => worksheetOf(deeds, memberId), [deeds, memberId]);
  const rewards = useMemo(() => rewardsInView.filter((reward) => !reward.archived), [rewardsInView]);
  return { categories, achievements, ownDeeds, storeDeeds, rewards };
}
