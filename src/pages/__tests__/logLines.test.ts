import { describe, expect, it } from "vitest";
import type { LedgerEntry } from "../../data/data";
import { lineMatcherOf, logLineOf } from "../logLines";

const labels = {
  nameOf: (memberId: string) => ({ ann: "Ann", bob: "Bob" })[memberId] ?? "",
  typeOf: (type: LedgerEntry["type"]) => type.toUpperCase(),
  amountOf: (entry: LedgerEntry) => `${entry.amount} ${entry.coin}`,
};

function entryOf(overrides: Partial<LedgerEntry>): LedgerEntry {
  return { id: "e", memberId: "ann", type: "earn", amount: 3, coin: "bronze", at: new Date(2026, 11, 8, 9, 5).toISOString(), ...overrides } as LedgerEntry;
}

describe("log lines", () => {
  it("print time, member, type, signed amount, counterpart and note on one line", () => {
    expect(logLineOf(entryOf({ type: "transfer", amount: -2, counterpartId: "bob", note: "Gift" }), labels)).toBe(
      "2026-12-08 09:05  Ann  TRANSFER  -2 bronze  → Bob  Gift",
    );
    expect(logLineOf(entryOf({}), labels)).toBe("2026-12-08 09:05  Ann  EARN  +3 bronze");
  });
});

describe("line matcher", () => {
  const lines = ["2026-12-08 09:05  Ann  EARN  +3 bronze", "2026-12-09 10:00  Bob  SPEND  -1 silver"];

  it("finds plain text anywhere in a line, ignoring case", () => {
    const matcher = lineMatcherOf("bob", false);
    expect(lines.filter(matcher.matches)).toEqual([lines[1]]);
  });

  it("treats the text as a pattern when regex is on, and as plain text when it is off", () => {
    expect(lines.filter(lineMatcherOf("^2026-12-0[89].*\\+", true).matches)).toEqual([lines[0]]);
    expect(lines.filter(lineMatcherOf("^2026", false).matches)).toEqual([]);
  });

  it("matches nothing and reports an invalid pattern", () => {
    const matcher = lineMatcherOf("([", true);
    expect(matcher.isValid).toBe(false);
    expect(lines.filter(matcher.matches)).toEqual([]);
  });
});
