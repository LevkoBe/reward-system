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
    expect(placeOrder(group.tables, group.spendRecords(), ann, group.rewards)).toEqual({ placed: true });
    expect(group.spendRecords().cartTotal(bob)).toBe(30);
    expect(group.spendRecords().available(bob)).toBe(30);
  });
});

describe("placing and fulfilling an order", () => {
  it("an order larger than available places nothing and reports the shortfall", () => {
    const ball = rewardRow({ cost: 20 });
    const group = groupWithBalance([ball], { [ann]: 30 });
    fillCart(group, ann, ball, 2);
    expect(placeOrder(group.tables, group.spendRecords(), ann, group.rewards)).toEqual({ placed: false, shortfall: 10 });
    expect(group.orders.every((order) => !order.placed)).toBe(true);
    expect(group.spendRecords().available(ann)).toBe(30);
  });

  it("placing reserves the cost, rejecting releases it, and delivering turns the reservation into a ledger entry", () => {
    const ball = rewardRow({ cost: 8 });
    const group = groupWithBalance([ball], { [ann]: 30 });
    fillCart(group, ann, ball, 2);
    placeOrder(group.tables, group.spendRecords(), ann, group.rewards);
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
    expect(records.rewardMetrics(ball, ann)).toEqual({ value: 8, pending: 0, price: 8 });
  });

  it("a withdrawn unit releases its reservation, and only an unreviewed unit can be withdrawn", () => {
    const ball = rewardRow({ cost: 5 });
    const group = groupWithBalance([ball], { [ann]: 20 });
    fillCart(group, ann, ball, 2);
    placeOrder(group.tables, group.spendRecords(), ann, group.rewards);
    const [first, second] = group.orders;
    reviewOrder(group.tables, second, "approved", nextTime());

    withdraw(group.tables, group.spendRecords(), first);
    withdraw(group.tables, group.spendRecords(), second);
    expect(group.orders).toEqual([second]);
    expect(group.spendRecords().available(ann)).toBe(15);
  });
});

describe("rewards that aren't public", () => {
  it("a player's own reward can't be put in the cart", () => {
    const ownReward = rewardRow({ cost: 6, stage: "private", ownerId: ann });
    const group = groupWithBalance([ownReward], { [ann]: 20 });
    fillCart(group, ann, ownReward, 1);
    expect(group.orders).toEqual([]);
  });

  it("a draft of a public reward is bought as the public reward, at its price", () => {
    const lesson = rewardRow({ cost: 6 });
    const draft = rewardRow({ cost: 0, stage: "private", ownerId: ann, replacesId: lesson.id });
    const group = groupWithBalance([lesson, draft], { [ann]: 20 });
    fillCart(group, ann, draft, 1);
    expect(group.orders.map((order) => order.rewardId)).toEqual([lesson.id]);
    expect(group.spendRecords().cartTotal(ann)).toBe(6);
  });
});

describe("a reward's limit", () => {
  it("lets only the first buyers take a unit, counting placed orders of everyone", () => {
    const ticket = rewardRow({ cost: 1, limit: 2 });
    const group = groupWithBalance([ticket], { [ann]: 20, [bob]: 20 });
    fillCart(group, ann, ticket, 3);
    expect(group.spendRecords().cartUnits(ann)).toHaveLength(2);
    placeOrder(group.tables, group.spendRecords(), ann, group.rewards);
    fillCart(group, bob, ticket, 1);
    expect(group.spendRecords().cartUnits(bob)).toHaveLength(0);
  });

  it("refuses an order whose cart went over the limit because others ordered first", () => {
    const ticket = rewardRow({ cost: 1, limit: 1 });
    const group = groupWithBalance([ticket], { [ann]: 20, [bob]: 20 });
    fillCart(group, ann, ticket, 1);
    fillCart(group, bob, ticket, 1);
    expect(placeOrder(group.tables, group.spendRecords(), ann, group.rewards)).toEqual({ placed: true });
    expect(placeOrder(group.tables, group.spendRecords(), bob, group.rewards)).toEqual({ placed: false, soldOut: [ticket] });
  });
});
