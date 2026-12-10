import { useEffect } from "react";
import { useDataStatus, useRows, useTable } from "../data/data";
import { nextOrder } from "../derived/derived";
import { convertIdeas } from "./ideaConversion";

export function useIdeaConversion(memberId: string | undefined): void {
  const status = useDataStatus();
  const ideas = useRows("ideas");
  const reviews = useRows("reviews");
  const categories = useRows("categories");
  const rewards = useRows("rewards");
  const ideaTable = useTable("ideas");
  const rewardTable = useTable("rewards");

  useEffect(() => {
    const myIdeas = ideas.filter((idea) => idea.memberId === memberId);
    const spendCategory = categories.find((category) => category.side === "spend");
    if (status !== "ready" || myIdeas.length === 0 || !spendCategory) return;
    convertIdeas(
      { ideas: ideaTable, rewards: rewardTable },
      myIdeas,
      reviews,
      spendCategory.id,
      nextOrder(rewards),
    );
  }, [memberId, status, ideas, reviews, categories, rewards, ideaTable, rewardTable]);
}
