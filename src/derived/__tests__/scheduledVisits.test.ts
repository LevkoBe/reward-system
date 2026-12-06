import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { Claim } from "../../data/data";
import { deedRow } from "../../commands/__tests__/memoryGroup";
import { claimTimeOn, scheduledVisits } from "../derived";

beforeAll(() => {
  vi.stubEnv("TZ", "Europe/Kyiv");
});
afterAll(() => {
  vi.unstubAllEnvs();
});

const wednesday = new Date(2026, 2, 11, 15);
const daily = deedRow({ kind: "scheduled", recurrence: { every: "day", from: "2026-03-01" } });

function approvedOn(day: Date, sign: 1 | -1 = 1): Claim {
  return { id: `claim-${day.getTime()}-${sign}`, deedId: daily.id, memberId: "ann", sign, at: claimTimeOn(day, wednesday) } as Claim;
}

function stateOn(claims: readonly Claim[], day: Date) {
  return scheduledVisits([daily], claims, wednesday).find((visit) => visit.date.getTime() === day.getTime())?.state;
}

const tuesday = new Date(2026, 2, 10);
const today = new Date(2026, 2, 11);
const thursday = new Date(2026, 2, 12);

describe("scheduled visits", () => {
  it("marks a past day without an approved claim missed, and today and later due", () => {
    expect(stateOn([], tuesday)).toBe("missed");
    expect(stateOn([], today)).toBe("due");
    expect(stateOn([], thursday)).toBe("due");
  });

  it("marks a day done once an approved claim lands on it", () => {
    expect(stateOn([approvedOn(tuesday)], tuesday)).toBe("done");
    expect(stateOn([approvedOn(today)], today)).toBe("done");
  });

  it("marks a day missed again when its claim is taken back", () => {
    expect(stateOn([approvedOn(tuesday), approvedOn(tuesday, -1)], tuesday)).toBe("missed");
  });

  it("covers a week back and two weeks ahead", () => {
    const days = scheduledVisits([daily], [], wednesday).map((visit) => visit.date);
    expect(days[0]).toEqual(new Date(2026, 2, 4));
    expect(days[days.length - 1]).toEqual(new Date(2026, 2, 25));
  });

  it("shows a weekly deed missed once its day passes", () => {
    const weekly = deedRow({ kind: "scheduled", recurrence: { every: "week", on: [2], from: "2026-03-01" } });
    const states = scheduledVisits([weekly], [], wednesday).map((visit) => [visit.date.getDate(), visit.state]);
    expect(states).toEqual([
      [10, "missed"],
      [17, "due"],
      [24, "due"],
    ]);
  });
});
