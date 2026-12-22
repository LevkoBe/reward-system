import { describe, expect, it } from "vitest";
import type { LogRow } from "../../derived/derived";
import type { LogType } from "../../rules/rules";
import { lineMatcherOf, logLineOf } from "../logLines";

const labels = {
  nameOf: (memberId: string) => ({ ann: "Ann", bob: "Bob" })[memberId] ?? "",
  typeOf: (type: LogType) => type.toUpperCase(),
  amountOf: (row: LogRow) => row.prices.map((price) => `${price.count} ${price.coin}`).join(" · "),
  reasonOf: (row: LogRow) => row.note ?? "",
};

function rowOf(overrides: Partial<LogRow>): LogRow {
  return { id: "e", memberId: "ann", type: "earn", prices: [{ count: 3, coin: "bronze" }], lines: [], at: new Date(2026, 11, 8, 9, 5).toISOString(), ...overrides };
}

describe("log lines", () => {
  it("print time, member, type, amount and reason on one line, leaving out empty parts", () => {
    expect(logLineOf(rowOf({ type: "transfer", prices: [{ count: -2, coin: "bronze" }], note: "Gift" }), labels)).toBe(
      "2026-12-08 09:05  Ann  TRANSFER  -2 bronze  Gift",
    );
    expect(logLineOf(rowOf({ type: "edit", prices: [] }), labels)).toBe("2026-12-08 09:05  Ann  EDIT");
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
