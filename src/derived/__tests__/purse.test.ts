import { describe, expect, it } from "vitest";
import { Purse } from "../derived";

const purse = Purse.of([
  { count: 2, coin: "silver" },
  { count: 4, coin: "copper" },
  { count: 1, coin: "gold" },
]);

describe("purse", () => {
  it("lists the kinds it holds, highest first", () => {
    expect(purse.prices()).toEqual([
      { count: 1, coin: "gold" },
      { count: 2, coin: "silver" },
      { count: 4, coin: "copper" },
    ]);
  });

  it("values every kind in copper", () => {
    expect(purse.copperValue()).toBe(27 + 2 * 9 + 4);
  });

  it("covers a need only when every kind is there, whatever the total value", () => {
    expect(purse.shortfallOf(Purse.of([{ count: 2, coin: "silver" }])).isEmpty()).toBe(true);
    expect(purse.shortfallOf(Purse.of([{ count: 1, coin: "bronze" }])).isEmpty()).toBe(false);
    expect(purse.shortfallOf(Purse.of([{ count: 3, coin: "silver" }, { count: 1, coin: "bronze" }])).prices()).toEqual([
      { count: 1, coin: "silver" },
      { count: 1, coin: "bronze" },
    ]);
  });

  it("takes away per kind, and is empty once everything is taken", () => {
    const fewer = purse.minus(Purse.of([{ count: 1, coin: "silver" }]));
    expect(fewer.prices()).toEqual([
      { count: 1, coin: "gold" },
      { count: 1, coin: "silver" },
      { count: 4, coin: "copper" },
    ]);
    expect(fewer.minus(fewer).isEmpty()).toBe(true);
  });

  it("breaks a copper value into as few coins as possible", () => {
    expect(Purse.worth(27 + 2 * 9 + 4).prices()).toEqual([
      { count: 1, coin: "gold" },
      { count: 2, coin: "silver" },
      { count: 1, coin: "bronze" },
      { count: 1, coin: "copper" },
    ]);
    expect(Purse.worth(-5).isEmpty()).toBe(true);
  });
});

describe("fair payout", () => {
  const payoutOf = (prices: Parameters<typeof Purse.of>[0]) => Purse.of(prices).fairPayout().prices();

  it("pays a purse without debts as it is", () => {
    expect(payoutOf([{ count: 2, coin: "silver" }, { count: 5, coin: "bronze" }])).toEqual([
      { count: 2, coin: "silver" },
      { count: 5, coin: "bronze" },
    ]);
  });

  it("covers a debt by breaking the nearest higher coin at the fair rate", () => {
    expect(payoutOf([{ count: 2, coin: "silver" }, { count: -3, coin: "bronze" }])).toEqual([{ count: 1, coin: "silver" }]);
    expect(payoutOf([{ count: 1, coin: "gold" }, { count: -1, coin: "bronze" }])).toEqual([
      { count: 2, coin: "silver" },
      { count: 2, coin: "bronze" },
    ]);
  });

  it("covers a debt in a higher coin with lower coins of the same worth", () => {
    expect(payoutOf([{ count: -1, coin: "silver" }, { count: 5, coin: "bronze" }])).toEqual([{ count: 2, coin: "bronze" }]);
  });

  it("pays nothing when the debts are worth as much as the gains or more", () => {
    expect(payoutOf([{ count: 1, coin: "silver" }, { count: -3, coin: "bronze" }])).toEqual([]);
    expect(payoutOf([{ count: 1, coin: "bronze" }, { count: -1, coin: "silver" }])).toEqual([]);
  });
});
