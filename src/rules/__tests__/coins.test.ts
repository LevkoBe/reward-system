import { describe, expect, it } from "vitest";
import { coinCountOf, copperValueOfPrice, exchangeYield, nearestCoinOf } from "../rules";

describe("exchanging coins", () => {
  it("pays the fair count minus one coin", () => {
    expect(exchangeYield("copper", "bronze", 9)).toBe(2);
    expect(exchangeYield("bronze", "copper", 2)).toBe(5);
    expect(exchangeYield("silver", "gold", 6)).toBe(1);
  });

  it("pays nothing when the fair count is one coin or less, or the kinds are the same", () => {
    expect(exchangeYield("copper", "bronze", 5)).toBe(0);
    expect(exchangeYield("copper", "silver", 9)).toBe(0);
    expect(exchangeYield("gold", "gold", 10)).toBe(0);
  });
});

describe("the coin nearest to an old Belevon amount", () => {
  it("steps one kind up per tripling, and stays within the ladder", () => {
    expect([0, 0.3, 1, 3, 9, 27, 1000].map(nearestCoinOf)).toEqual(["bronze", "copper", "bronze", "silver", "gold", "unique", "unique"]);
  });
});

describe("counting coins in a copper value", () => {
  it.each(["copper", "silver", "gold"] as const)("counts a copper value back in %s, never in a bigger coin", (coin) => {
    expect(coinCountOf(copperValueOfPrice({ count: 4, coin }), coin)).toBe(4);
  });
});
