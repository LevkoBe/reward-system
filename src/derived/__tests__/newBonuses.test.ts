import { describe, expect, it } from "vitest";
import type { LedgerEntry } from "../../data/data";
import { bonusesAfter, latestByAt } from "../derived";

function entry(type: LedgerEntry["type"], at: string, memberId = "ann"): LedgerEntry {
  return { id: `${memberId}-${type}-${at}`, memberId, type, amount: 1, coin: "copper", at } as LedgerEntry;
}

const ledger = [
  entry("bonus", "2026-03-01T10:00:00Z"),
  entry("earn", "2026-03-02T10:00:00Z"),
  entry("bonus", "2026-03-03T10:00:00Z"),
  entry("bonus", "2026-03-04T10:00:00Z", "bob"),
];

describe("bonuses a member hasn't seen", () => {
  it("lists only the member's bonuses written after the seen mark", () => {
    expect(bonusesAfter("ann", ledger, "2026-03-01T10:00:00Z").map((bonus) => bonus.at)).toEqual(["2026-03-03T10:00:00Z"]);
  });

  it("moves the seen mark to the newest bonus shown, so a later bonus still shows", () => {
    const shown = bonusesAfter("ann", ledger, "2026-02-01T00:00:00Z");
    const seenAt = latestByAt(shown)!.at;
    expect(bonusesAfter("ann", ledger, seenAt)).toEqual([]);
    expect(bonusesAfter("ann", [...ledger, entry("bonus", "2026-03-05T10:00:00Z")], seenAt)).toHaveLength(1);
  });
});
