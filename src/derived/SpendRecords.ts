import type { LedgerEntry, Order, Reward, Review } from "../data/data";
import type { Price } from "../rules/rules";
import { balance } from "./balance";
import { ExchangeRecords } from "./ExchangeRecords";
import { Purse } from "./Purse";
import { targetIdOf } from "./Publications";
import { RequestLog } from "./RequestLog";
import { latestByAt } from "./rowMath";

export type OrderState =
  | "cart"
  | "placed"
  | "approved"
  | "rejected"
  | "delivered";

export type RewardMetrics = {
  delivered: number;
  pending: number;
};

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
    return {
      delivered: delivered.length,
      pending: waiting.length,
    };
  }

  private costOfUnits(units: readonly Order[]): Purse {
    return Purse.of(units.map((order) => this.priceOf(order.rewardId)));
  }
}
