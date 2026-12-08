import type { Order, Reward } from "../data/data";
import { isUnlocked, type SpendRecords } from "../derived/derived";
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
  | { placed: false; shortfall: number };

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
  if (delta > 0) {
    tables.orders.insert({ memberId, rewardId: reward.id, placed: false, at });
    return;
  }
  const newest = records.newestCartUnit(memberId, reward.id);
  if (newest) tables.orders.remove(newest.id);
}

export function placeOrder(
  tables: SpendTables,
  records: SpendRecords,
  memberId: string,
): PlaceOrderResult {
  const shortfall = records.cartTotal(memberId) - records.available(memberId);
  if (shortfall > 0) return { placed: false, shortfall };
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
  if (records.orderState(order) !== "approved") return;
  tables.ledger.insert({
    memberId: order.memberId,
    type: "spend",
    amount: -reward.cost,
    requestId: order.id,
    at,
  });
}
