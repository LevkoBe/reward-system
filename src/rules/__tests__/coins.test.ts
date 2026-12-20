import { describe, expect, it } from "vitest";
import { exchangeYield, nearestCoinOf, priceOfCopper } from "../rules";

describe("exchanging coins", () => {
  it("pays the whole fair count when there is no fee", () => {
    expect(exchangeYield("copper", "bronze", 3, 0)).toBe(1);
    expect(exchangeYield("bronze", "copper", 2, 0)).toBe(6);
    expect(exchangeYield("silver", "gold", 6, 0)).toBe(2);
  });

  it("takes the fee in copper from the value given before converting", () => {
    expect(exchangeYield("copper", "bronze", 4, 1)).toBe(1);
    expect(exchangeYield("copper", "bronze", 3, 1)).toBe(0);
    expect(exchangeYield("bronze", "copper", 2, 1)).toBe(5);
    expect(exchangeYield("silver", "bronze", 2, 3)).toBe(5);
    expect(exchangeYield("silver", "gold", 6, 3)).toBe(1);
  });

  it("pays nothing when the fee eats the value, or the kinds are the same", () => {
    expect(exchangeYield("copper", "bronze", 2, 3)).toBe(0);
    expect(exchangeYield("gold", "gold", 10, 0)).toBe(0);
  });
});

describe("the coin nearest to an old Belevon amount", () => {
  it("steps one kind up per tripling, and stays within the ladder", () => {
    expect([0, 0.3, 1, 3, 9, 27, 1000].map(nearestCoinOf)).toEqual(["bronze", "copper", "bronze", "silver", "gold", "unique", "unique"]);
  });
});

describe("one coin worth a copper amount", () => {
  it("pays in the largest coin it takes at least three of, rounded to whole coins", () => {
    expect([0.4, 0.5, 8, 9, 20, 100, 300].map(priceOfCopper)).toEqual([
      { count: 0, coin: "copper" },
      { count: 1, coin: "copper" },
      { count: 8, coin: "copper" },
      { count: 3, coin: "bronze" },
      { count: 7, coin: "bronze" },
      { count: 4, coin: "gold" },
      { count: 4, coin: "unique" },
    ]);
  });
});
