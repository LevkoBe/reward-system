import { describe, expect, it } from "vitest";
import type { Reward } from "../../data/data";
import { balance, Purse, type CoinExchange } from "../../derived/derived";
import { addToCart, deliver, discardFromCart, placeOrder, requestExchange, reviewOrder, settle, withdraw } from "../commands";
import { memoryGroup, nextTime, rewardRow } from "./memoryGroup";

const ann = "ann";
const bob = "bob";
const noAchievements = () => 0;

type Group = ReturnType<typeof memoryGroup>;

function requestFor(group: Group, memberId: string, coinExchange: CoinExchange) {
  requestExchange(group.tables, group.spendRecords().available(memberId), memberId, coinExchange, nextTime());
}

function settleExchanges(group: Group) {
  settle(group.tables, group.spendRecords().exchangeRecords.owedEntries(), nextTime());
}

function exchangeAndSettle(group: Group, memberId: string, coinExchange: CoinExchange) {
  requestFor(group, memberId, coinExchange);
  settleExchanges(group);
}

function groupWithBalance(rewards: Reward[], balanceByMember: Record<string, number>) {
  const group = memoryGroup(rewards);
  for (const [memberId, amount] of Object.entries(balanceByMember)) {
    group.tables.ledger.insert({ memberId, type: "earn", amount, coin: "bronze", at: nextTime() });
  }
  return group;
}

function fillCart(group: ReturnType<typeof memoryGroup>, memberId: string, reward: Reward, units: number) {
  for (let unit = 0; unit < units; unit++) {
    addToCart(group.tables, group.spendRecords(), memberId, reward, 1, noAchievements, nextTime());
  }
}

describe("the cart", () => {
  it("removes every unit of one reward at once, leaving the others and placed orders", () => {
    const ball = rewardRow({ id: "ball" });
    const kite = rewardRow({ id: "kite" });
    const group = groupWithBalance([ball, kite], { ann: 100 });
    fillCart(group, "ann", ball, 1);
    placeOrder(group.tables, group.spendRecords(), "ann");
    fillCart(group, "ann", ball, 2);
    fillCart(group, "ann", kite, 1);
    discardFromCart(group.tables, group.spendRecords(), "ann", "ball");
    expect(group.spendRecords().cartUnits("ann").map((unit) => unit.rewardId)).toEqual(["kite"]);
    expect(group.orders.filter((order) => order.placed).map((order) => order.rewardId)).toEqual(["ball"]);
  });

  it("−1 removes the newest cart unit, and does nothing with an empty cart", () => {
    const ball = rewardRow({ cost: 5 });
    const group = groupWithBalance([ball], { [ann]: 50 });
    addToCart(group.tables, group.spendRecords(), ann, ball, -1, noAchievements, nextTime());
    expect(group.orders).toHaveLength(0);
    fillCart(group, ann, ball, 2);
    addToCart(group.tables, group.spendRecords(), ann, ball, -1, noAchievements, nextTime());
    expect(group.spendRecords().cartTotal(ann).count("bronze")).toBe(5);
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
    expect(group.spendRecords().cartTotal(ann).count("bronze")).toBe(10);
    expect(placeOrder(group.tables, group.spendRecords(), ann)).toEqual({ placed: true });
    expect(group.spendRecords().cartTotal(bob).count("bronze")).toBe(30);
    expect(group.spendRecords().available(bob).count("bronze")).toBe(30);
  });
});

describe("placing and fulfilling an order", () => {
  it("an order larger than available places nothing and reports the shortfall", () => {
    const ball = rewardRow({ cost: 20 });
    const group = groupWithBalance([ball], { [ann]: 30 });
    fillCart(group, ann, ball, 2);
    expect(placeOrder(group.tables, group.spendRecords(), ann)).toEqual({
      placed: false,
      shortfall: Purse.of([{ count: 10, coin: "bronze" }]),
    });
    expect(group.orders.every((order) => !order.placed)).toBe(true);
    expect(group.spendRecords().available(ann).count("bronze")).toBe(30);
  });

  it("placing reserves the cost, rejecting releases it, and delivering turns the reservation into a ledger entry", () => {
    const ball = rewardRow({ cost: 8 });
    const group = groupWithBalance([ball], { [ann]: 30 });
    fillCart(group, ann, ball, 2);
    placeOrder(group.tables, group.spendRecords(), ann);
    expect(group.spendRecords().reserved(ann).count("bronze")).toBe(16);
    expect(group.spendRecords().available(ann).count("bronze")).toBe(14);

    const [first, second] = group.orders;
    reviewOrder(group.tables, first, "rejected", nextTime());
    expect(group.spendRecords().available(ann).count("bronze")).toBe(22);

    deliver(group.tables, group.spendRecords(), second, ball, nextTime());
    expect(group.ledger).toHaveLength(1);
    reviewOrder(group.tables, second, "approved", nextTime());
    expect(group.spendRecords().available(ann).count("bronze")).toBe(22);
    deliver(group.tables, group.spendRecords(), second, ball, nextTime());
    const records = group.spendRecords();
    expect(records.orderState(second)).toBe("delivered");
    expect(records.reserved(ann).count("bronze")).toBe(0);
    expect(records.available(ann).count("bronze")).toBe(22);
    expect(group.ledger[group.ledger.length - 1]).toMatchObject({ type: "spend", amount: -8, coin: "bronze", requestId: second.id });
    expect(records.rewardMetrics(ball, ann)).toEqual({ delivered: 1, pending: 0 });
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
    expect(group.spendRecords().available(ann).count("bronze")).toBe(15);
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
    expect(group.spendRecords().cartTotal(ann).count("bronze")).toBe(6);
  });
});

describe("paying in coins of the reward's kind", () => {
  it("refuses a gold reward while the wallet holds only silver, and accepts it after exchanging silver for gold", () => {
    const sword = rewardRow({ cost: 1, coin: "gold" });
    const group = memoryGroup([sword]);
    group.tables.ledger.insert({ memberId: ann, type: "earn", amount: 6, coin: "silver", at: nextTime() });
    fillCart(group, ann, sword, 1);

    expect(placeOrder(group.tables, group.spendRecords(), ann)).toEqual({
      placed: false,
      shortfall: Purse.of([{ count: 1, coin: "gold" }]),
    });

    exchangeAndSettle(group, ann, { from: "silver", to: "gold", giveCount: 6, fee: 1 });
    expect(balance(ann, group.ledger).prices()).toEqual([{ count: 1, coin: "gold" }]);
    expect(placeOrder(group.tables, group.spendRecords(), ann)).toEqual({ placed: true });

    reviewOrder(group.tables, group.orders[0], "approved", nextTime());
    deliver(group.tables, group.spendRecords(), group.orders[0], sword, nextTime());
    expect(balance(ann, group.ledger).isEmpty()).toBe(true);
  });

  it("refuses an exchange that yields nothing or that needs coins the wallet doesn't have free", () => {
    const sword = rewardRow({ cost: 2, coin: "silver" });
    const group = memoryGroup([sword]);
    group.tables.ledger.insert({ memberId: ann, type: "earn", amount: 3, coin: "silver", at: nextTime() });
    fillCart(group, ann, sword, 1);
    placeOrder(group.tables, group.spendRecords(), ann);
    const ledgerBefore = [...group.ledger];

    exchangeAndSettle(group, ann, { from: "silver", to: "gold", giveCount: 1, fee: 1 });
    exchangeAndSettle(group, ann, { from: "silver", to: "bronze", giveCount: 2, fee: 1 });
    expect(group.ledger).toEqual(ledgerBefore);

    exchangeAndSettle(group, ann, { from: "silver", to: "bronze", giveCount: 1, fee: 1 });
    expect(balance(ann, group.ledger).prices()).toEqual([
      { count: 2, coin: "silver" },
      { count: 2, coin: "bronze" },
    ]);
  });
});

describe("exchanging through the admin's device", () => {
  function groupWithSilver(count: number) {
    const group = memoryGroup();
    group.tables.ledger.insert({ memberId: ann, type: "earn", amount: count, coin: "silver", at: nextTime() });
    return group;
  }

  it("reserves the given coins and moves nothing until the exchange is settled, then settles it once", () => {
    const group = groupWithSilver(3);
    requestFor(group, ann, { from: "silver", to: "bronze", giveCount: 2, fee: 1 });

    expect(balance(ann, group.ledger).prices()).toEqual([{ count: 3, coin: "silver" }]);
    expect(group.spendRecords().available(ann).prices()).toEqual([{ count: 1, coin: "silver" }]);

    settleExchanges(group);
    settleExchanges(group);
    expect(balance(ann, group.ledger).prices()).toEqual([
      { count: 1, coin: "silver" },
      { count: 5, coin: "bronze" },
    ]);
    expect(group.spendRecords().exchangeRecords.pending(ann)).toEqual([]);
  });

  it("settles with the fee the exchange was asked with, whatever the fee is now", () => {
    const group = groupWithSilver(3);
    requestFor(group, ann, { from: "silver", to: "bronze", giveCount: 1, fee: 0 });
    requestFor(group, ann, { from: "silver", to: "bronze", giveCount: 1, fee: 3 });

    settleExchanges(group);
    expect(balance(ann, group.ledger).prices()).toEqual([
      { count: 1, coin: "silver" },
      { count: 5, coin: "bronze" },
    ]);
  });

  it("frees the reserved coins when a waiting exchange is cancelled", () => {
    const group = groupWithSilver(3);
    requestFor(group, ann, { from: "silver", to: "bronze", giveCount: 3, fee: 1 });
    group.exchanges.splice(0, 1);

    settleExchanges(group);
    expect(group.spendRecords().available(ann).prices()).toEqual([{ count: 3, coin: "silver" }]);
  });

  it("never settles an exchange written past the dialog that the balance can't cover", () => {
    const group = groupWithSilver(3);
    group.tables.exchanges.insert({ memberId: ann, from: "silver", to: "bronze", giveCount: 2, fee: 1, at: nextTime() });
    group.tables.exchanges.insert({ memberId: ann, from: "silver", to: "bronze", giveCount: 2, fee: 1, at: nextTime() });

    settleExchanges(group);
    expect(balance(ann, group.ledger).prices()).toEqual([
      { count: 1, coin: "silver" },
      { count: 5, coin: "bronze" },
    ]);
    expect(group.spendRecords().exchangeRecords.pending(ann)).toHaveLength(1);
  });
});
