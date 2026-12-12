import type { Order, Reward } from "../data/data";
import {
  isPublic,
  isSponsored,
  isUnlocked,
  ledgerAmountOf,
  rewardPriceOf,
  targetIdOf,
  type Purse,
  type SpendRecords,
} from "../derived/derived";
import type { StepSign } from "./earnCommands";
import { now, type WriterOf } from "./writers";

export interface SpendTables {
  orders: Pick<WriterOf<"orders">, "insert" | "update" | "remove">;
  ledger: Pick<WriterOf<"ledger">, "insert">;
  reviews: Pick<WriterOf<"reviews">, "insert">;
}

export type OrderVerdict = "approved" | "rejected";

export type LevelOfAchievement = (achievementId: string) => number;

export type PlaceOrderResult =
  | { placed: true }
  | { placed: false; shortfall: Purse }
  | { placed: false; soldOut: Reward[] };

export function isPurchasable(reward: Reward, memberId: string): boolean {
  const isOthersSponsored = isSponsored(reward) && reward.ownerId !== memberId;
  return isPublic(reward) || isOthersSponsored || reward.replacesId !== undefined;
}

export function addToCart(
  tables: SpendTables,
  records: SpendRecords,
  memberId: string,
  reward: Reward,
  delta: StepSign,
  levelOfAchievement: LevelOfAchievement,
  at = now(),
): void {
  if (!isUnlocked(reward, levelOfAchievement)) return;
  const rewardId = targetIdOf(reward);
  if (delta > 0) {
    if (!isPurchasable(reward, memberId) || !records.hasRoomFor(reward, memberId)) return;
    tables.orders.insert({ memberId, rewardId, placed: false, at });
    return;
  }
  const newest = records.newestCartUnit(memberId, rewardId);
  if (newest) tables.orders.remove(newest.id);
}

function soldOutInCart(
  records: SpendRecords,
  memberId: string,
  rewards: readonly Reward[],
): Reward[] {
  const cartRewardIds = new Set(
    records.cartUnits(memberId).map((unit) => unit.rewardId),
  );
  return rewards.filter(
    (reward) =>
      cartRewardIds.has(reward.id) && records.isOverLimit(reward, memberId),
  );
}

export function placeOrder(
  tables: SpendTables,
  records: SpendRecords,
  memberId: string,
  rewards: readonly Reward[],
): PlaceOrderResult {
  const soldOut = soldOutInCart(records, memberId, rewards);
  if (soldOut.length > 0) return { placed: false, soldOut };
  const shortfall = records.available(memberId).shortfallOf(records.cartTotal(memberId));
  if (!shortfall.isEmpty()) return { placed: false, shortfall };
  for (const unit of records.cartUnits(memberId))
    tables.orders.update(unit.id, { placed: true });
  return { placed: true };
}

export function withdraw(
  tables: SpendTables,
  records: SpendRecords,
  order: Order,
): void {
  if (records.orderState(order) === "placed") tables.orders.remove(order.id);
}

export function reviewOrder(
  tables: SpendTables,
  order: Order,
  verdict: OrderVerdict,
  at = now(),
): void {
  tables.reviews.insert({ requestId: order.id, verdict, at });
}

export function deliver(
  tables: SpendTables,
  records: SpendRecords,
  order: Order,
  reward: Reward,
  at = now(),
): void {
  if (records.orderState(order) !== "approved" || !isPublic(reward)) return;
  tables.ledger.insert({
    memberId: order.memberId,
    type: "spend",
    ...ledgerAmountOf({ ...rewardPriceOf(reward), count: -reward.cost }),
    requestId: order.id,
    note: reward.name,
    at,
  });
}
