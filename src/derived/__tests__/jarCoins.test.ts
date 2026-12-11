import { describe, expect, it } from "vitest";
import type { LedgerEntry } from "../../data/data";
import type { CoinKind } from "../../rules/rules";
import { jarCoinsOf } from "../derived";

function entry(type: LedgerEntry["type"], amount: number, coin: CoinKind, at: string, memberId = "ann"): LedgerEntry {
  return { id: `${at}-${type}`, memberId, type, amount, coin, at } as LedgerEntry;
}

describe("the jar of completion", () => {
  it("holds one coin per approved deed in the order they were earned, ignoring bonuses, spending and other players", () => {
    const ledger = [
      entry("earn", 1, "gold", "2026-03-03"),
      entry("earn", 1, "copper", "2026-03-01"),
      entry("bonus", 5, "bronze", "2026-03-02"),
      entry("spend", -1, "copper", "2026-03-04"),
      entry("earn", 1, "silver", "2026-03-02", "bob"),
    ];
    expect(jarCoinsOf("ann", ledger)).toEqual(["copper", "gold"]);
  });

  it("loses the newest coin of the same kind when a deed is undone", () => {
    const ledger = [
      entry("earn", 1, "silver", "2026-03-01"),
      entry("earn", 1, "bronze", "2026-03-02"),
      entry("earn", 1, "silver", "2026-03-03"),
      entry("earn", -1, "bronze", "2026-03-04"),
      entry("earn", -1, "gold", "2026-03-05"),
    ];
    expect(jarCoinsOf("ann", ledger)).toEqual(["silver", "silver"]);
  });
});
