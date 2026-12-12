import type { LedgerEntry, Order, Reward, Review } from "../data/data";
import { copperValueOfPrice, type Price } from "../rules/rules";
import { balance, copperValueOfEntry } from "./balance";
import { ExchangeRecords } from "./ExchangeRecords";
import { rewardPriceOf } from "./itemPrices";
import { Purse } from "./Purse";
import { isWithinLimit } from "./limits";
import { targetIdOf } from "./Publications";
import { RequestLog } from "./RequestLog";
import { latestByAt, sum } from "./rowMath";

export type OrderState =
  | "cart"
  | "placed"
  | "approved"
  | "rejected"
  | "delivered";

export interface RewardMetrics {
  value: number;
  pending: number;
  price: number;
}

const reservingStates: ReadonlySet<OrderState> = new Set([
  "placed",
  "approved",
]);
const pendingStates: ReadonlySet<OrderState> = new Set([
  "cart",
  "placed",
  "approved",
]);

export class SpendRecords {
  private readonly requests: RequestLog;

  constructor(
    readonly orders: readonly Order[],
    readonly ledger: readonly LedgerEntry[],
    reviews: readonly Review[],
    private readonly priceOf: (rewardId: string) => Price,
    private readonly sponsorIdByOrderId: ReadonlyMap<string, string> = new Map(),
    readonly exchangeRecords = new ExchangeRecords([], ledger),
  ) {
    this.requests = new RequestLog(ledger, reviews);
  }

  sponsorIdOf(orderId: string): string | undefined {
    return this.sponsorIdByOrderId.get(orderId);
  }

  orderState(order: Order): OrderState {
    if (!order.placed) return "cart";
    if (this.requests.hasEntry(order.id)) return "delivered";
    const verdict = this.requests.latestReview(order.id)?.verdict;
    return verdict === "approved" || verdict === "rejected"
      ? verdict
      : "placed";
  }

  unitsInStates(states: ReadonlySet<OrderState>, memberId?: string): Order[] {
    return this.orders.filter(
      (order) =>
        states.has(this.orderState(order)) &&
        (memberId === undefined || order.memberId === memberId),
    );
  }

  cartUnits(memberId: string): Order[] {
    return this.unitsInStates(new Set(["cart"]), memberId);
  }

  newestCartUnit(memberId: string, rewardId: string): Order | undefined {
    return latestByAt(
      this.cartUnits(memberId).filter((order) => order.rewardId === rewardId),
    );
  }

  cartTotal(memberId: string): Purse {
    return this.costOfUnits(this.cartUnits(memberId));
  }

  reserved(memberId: string): Purse {
    return this.costOfUnits(this.unitsInStates(reservingStates, memberId)).plus(this.exchangeRecords.reserved(memberId));
  }

  available(memberId: string): Purse {
    return balance(memberId, this.ledger).minus(this.reserved(memberId));
  }

  hasRoomFor(reward: Reward, memberId: string): boolean {
    return isWithinLimit(reward, this.takenCount(reward, memberId));
  }

  isOverLimit(reward: Reward, memberId: string): boolean {
    return reward.limit !== undefined && this.takenCount(reward, memberId) > reward.limit;
  }

  hasOrdered(reward: Reward, memberId: string): boolean {
    return this.orders.some(
      (order) =>
        order.memberId === memberId &&
        order.rewardId === targetIdOf(reward) &&
        this.orderState(order) !== "rejected",
    );
  }

  paymentsOf(order: Order): LedgerEntry[] {
    return this.requests.entriesOf(order.id);
  }

  rewardMetrics(reward: Reward, memberId: string): RewardMetrics {
    const units = this.orders.filter(
      (order) =>
        order.memberId === memberId && order.rewardId === targetIdOf(reward),
    );
    const delivered = units.filter(
      (order) => this.orderState(order) === "delivered",
    );
    const waiting = units.filter((order) =>
      pendingStates.has(this.orderState(order)),
    );
    const unitValue = copperValueOfPrice(rewardPriceOf(reward));
    return {
      value: -sum(
        delivered
          .flatMap((order) => this.paymentsOf(order))
          .map(copperValueOfEntry),
      ),
      pending: waiting.length * unitValue,
      price: unitValue,
    };
  }

  private takenCount(reward: Reward, memberId: string): number {
    return this.orders.filter(
      (order) =>
        order.rewardId === targetIdOf(reward) &&
        (order.placed || order.memberId === memberId) &&
        this.orderState(order) !== "rejected",
    ).length;
  }

  private costOfUnits(units: readonly Order[]): Purse {
    return Purse.of(units.map((order) => this.priceOf(order.rewardId)));
  }
}
