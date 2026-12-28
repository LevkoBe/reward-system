import type { Achievement, Claim, Deed, Order, Reward } from "../data/data";
import { isPublic, type CategoryTreeContent } from "../derived/derived";
import type { WriterOf } from "./writers";

type RewardRemover = Pick<WriterOf<"rewards">, "update" | "remove">;
type DeedRemover = Pick<WriterOf<"deeds">, "update" | "remove">;

export interface CategoryTreeTables {
  categories: Pick<WriterOf<"categories">, "remove">;
  deeds: DeedRemover;
  rewards: RewardRemover;
}

export interface RemovalHistory {
  orders: readonly Order[];
  claims: readonly Claim[];
}

export function removeDeed(deeds: DeedRemover, deed: Deed, claims: readonly Claim[]): void {
  const isClaimed = claims.some((claim) => claim.deedId === deed.id);
  if (isClaimed) deeds.update(deed.id, { archived: true });
  else deeds.remove(deed.id);
}

export interface DeedHistory {
  deeds: readonly Deed[];
  claims: readonly Claim[];
}

export function removeDuplicates(writer: DeedRemover, { deeds, claims }: DeedHistory, removedIds: ReadonlySet<string>): void {
  const removedDeeds = deeds.filter((deed) => isPublic(deed) && removedIds.has(deed.id));
  for (const deed of removedDeeds) removeDeed(writer, deed, claims);
}

export function restoreDeeds(deeds: Pick<DeedRemover, "update">, deedIds: Iterable<string>): void {
  for (const deedId of deedIds) deeds.update(deedId, { archived: false });
}

export function removeReward(rewards: RewardRemover, reward: Reward, orders: readonly Order[]): void {
  const isOrdered = orders.some((order) => order.rewardId === reward.id);
  if (isOrdered) rewards.update(reward.id, { archived: true });
  else rewards.remove(reward.id);
}

export interface AchievementRemovalTables {
  achievements: Pick<WriterOf<"achievements">, "remove">;
  rewards: Pick<WriterOf<"rewards">, "update">;
}

export function removeAchievement(tables: AchievementRemovalTables, achievement: Achievement, lockedRewards: readonly Reward[]): void {
  for (const reward of lockedRewards) tables.rewards.update(reward.id, { gateAchievementId: undefined, gateLevel: undefined });
  tables.achievements.remove(achievement.id);
}

type CatalogItemUpdater = Pick<WriterOf<"deeds">, "update"> | Pick<WriterOf<"rewards">, "update">;

export function moveToCategory(items: CatalogItemUpdater, rows: readonly (Deed | Reward)[], categoryId: string | undefined): void {
  for (const row of rows) if (row.categoryId !== categoryId) items.update(row.id, { categoryId });
}

export function removeCategoryTree(tables: CategoryTreeTables, content: CategoryTreeContent, { orders, claims }: RemovalHistory): void {
  for (const deed of content.deeds) removeDeed(tables.deeds, deed, claims);
  for (const reward of content.rewards) removeReward(tables.rewards, reward, orders);
  for (const categoryId of content.categoryIds) tables.categories.remove(categoryId);
}
