import type { Order, Reward } from "../data/data";
import type { CategoryTreeContent } from "../derived/derived";
import type { WriterOf } from "./writers";

type RewardRemover = Pick<WriterOf<"rewards">, "update" | "remove">;

export interface CategoryTreeTables {
  categories: Pick<WriterOf<"categories">, "remove">;
  deeds: Pick<WriterOf<"deeds">, "remove">;
  rewards: RewardRemover;
}

export function removeReward(rewards: RewardRemover, reward: Reward, orders: readonly Order[]): void {
  const isOrdered = orders.some((order) => order.rewardId === reward.id);
  if (isOrdered) rewards.update(reward.id, { archived: true });
  else rewards.remove(reward.id);
}

export function removeCategoryTree(tables: CategoryTreeTables, content: CategoryTreeContent, orders: readonly Order[]): void {
  for (const deed of content.deeds) tables.deeds.remove(deed.id);
  for (const reward of content.rewards) removeReward(tables.rewards, reward, orders);
  for (const categoryId of content.categoryIds) tables.categories.remove(categoryId);
}
