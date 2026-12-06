import { describe, expect, it } from "vitest";
import type { Reward } from "../../data/data";
import { addToCart, deliver, placeOrder, reviewOrder, withdraw } from "../commands";
import { memoryGroup, nextTime, rewardRow } from "./memoryGroup";

const ann = "ann";
const bob = "bob";
const noAchievements = () => 0;

function groupWithBalance(rewards: Reward[], balanceByMember: Record<string, number>) {
  const group = memoryGroup(rewards);
  for (const [memberId, amount] of Object.entries(balanceByMember)) {
    group.tables.ledger.insert({ memberId, type: "earn", amount, at: nextTime() });
  }
  return group;
}

function fillCart(group: ReturnType<typeof memoryGroup>, memberId: string, reward: Reward, units: number) {
  for (let unit = 0; unit < units; unit++) {
    addToCart(group.tables, group.spendRecords(), memberId, reward, 1, noAchievements, nextTime());
  }
}

describe("the cart", () => {
  it("−1 removes the newest cart unit, and does nothing with an empty cart", () => {
    const ball = rewardRow({ cost: 5 });
    const group = groupWithBalance([ball], { [ann]: 50 });
    addToCart(group.tables, group.spendRecords(), ann, ball, -1, noAchievements, nextTime());
    expect(group.orders).toHaveLength(0);
    fillCart(group, ann, ball, 2);
    addToCart(group.tables, group.spendRecords(), ann, ball, -1, noAchievements, nextTime());
    expect(group.spendRecords().cartTotal(ann)).toBe(5);
  });

  it("a gated reward enters the cart only from its required level on", () => {
    const laptop = rewardRow({ cost: 5, gateAchievementId: "streak", gateLevel: 5 });
    const group = groupWithBalance([laptop], { [ann]: 50 });
    addToCart(group.tables, group.spendRecords(), ann, laptop, 1, () => 4, nextTime());
    expect(group.orders).toHaveLength(0);
    addToCart(group.tables, group.spendRecords(), ann, laptop, 1, () => 5, nextTime());
    expect(group.orders).toHaveLength(1);
  });

  it("two players' carts don't affect each other", () => {
    const ball = rewardRow({ cost: 10 });
    const group = groupWithBalance([ball], { [ann]: 10, [bob]: 30 });
    fillCart(group, ann, ball, 1);
    fillCart(group, bob, ball, 3);
    expect(group.spendRecords().cartTotal(ann)).toBe(10);
    expect(placeOrder(group.tables, group.spendRecords(), ann)).toEqual({ placed: true });
    expect(group.spendRecords().cartTotal(bob)).toBe(30);
    expect(group.spendRecords().available(bob)).toBe(30);
  });
});

describe("placing and fulfilling an order", () => {
  it("an order larger than available places nothing and reports the shortfall", () => {
    const ball = rewardRow({ cost: 20 });
    const group = groupWithBalance([ball], { [ann]: 30 });
    fillCart(group, ann, ball, 2);
    expect(placeOrder(group.tables, group.spendRecords(), ann)).toEqual({ placed: false, shortfall: 10 });
    expect(group.orders.every((order) => !order.placed)).toBe(true);
    expect(group.spendRecords().available(ann)).toBe(30);
  });

  it("placing reserves the cost, rejecting releases it, and delivering turns the reservation into a ledger entry", () => {
    const ball = rewardRow({ cost: 8 });
    const group = groupWithBalance([ball], { [ann]: 30 });
    fillCart(group, ann, ball, 2);
    placeOrder(group.tables, group.spendRecords(), ann);
    expect(group.spendRecords().reserved(ann)).toBe(16);
    expect(group.spendRecords().available(ann)).toBe(14);

    const [first, second] = group.orders;
    reviewOrder(group.tables, first, "rejected", nextTime());
    expect(group.spendRecords().available(ann)).toBe(22);

    deliver(group.tables, group.spendRecords(), second, ball, nextTime());
    expect(group.ledger).toHaveLength(1);
    reviewOrder(group.tables, second, "approved", nextTime());
    expect(group.spendRecords().available(ann)).toBe(22);
    deliver(group.tables, group.spendRecords(), second, ball, nextTime());
    const records = group.spendRecords();
    expect(records.orderState(second)).toBe("delivered");
    expect(records.reserved(ann)).toBe(0);
    expect(records.available(ann)).toBe(22);
    expect(group.ledger[group.ledger.length - 1]).toMatchObject({ type: "spend", amount: -8, requestId: second.id });
    expect(records.rewardMetrics(ball, ann)).toEqual({ value: 8, pending: 0 });
  });

  it("a withdrawn unit releases its reservation, and only an unreviewed unit can be withdrawn", () => {
    const ball = rewardRow({ cost: 5 });
    const group = groupWithBalance([ball], { [ann]: 20 });
    fillCart(group, ann, ball, 2);
    placeOrder(group.tables, group.spendRecords(), ann);
    const [first, second] = group.orders;
    reviewOrder(group.tables, second, "approved", nextTime());

    withdraw(group.tables, group.spendRecords(), first);
    withdraw(group.tables, group.spendRecords(), second);
    expect(group.orders).toEqual([second]);
    expect(group.spendRecords().available(ann)).toBe(15);
  });
});
