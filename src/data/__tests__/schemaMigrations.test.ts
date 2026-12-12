import { describe, expect, it } from "vitest";
import { schema } from "../schema";

function migrated(tableName: "deeds" | "rewards" | "achievements" | "claims" | "offers" | "ledger", storedRow: Record<string, unknown>, storedVersion: number) {
  return schema[tableName].options.migrate!(storedRow, storedVersion);
}

describe("migrating catalog rows to public items", () => {
  it("makes stored deeds, rewards and achievements public, dropping the sponsorship fields", () => {
    for (const tableName of ["deeds", "rewards", "achievements"] as const) {
      const row = migrated(tableName, { id: "x", name: "X", funding: "bank", pricing: "actual", creatorId: "m1" }, 2);
      expect(row).toMatchObject({ stage: "public", revision: 0 });
      expect(row).not.toHaveProperty("funding");
      expect(row).not.toHaveProperty("creatorId");
    }
  });

  it("puts an old backlog deed in the default backlog quadrant and gives a scheduled deed a due date", () => {
    const backlog = migrated("deeds", { id: "n", kind: "backlog", boardColumn: "next", order: 5 }, 2);
    expect(backlog).toMatchObject({ list: "important-not-urgent", repeat: "never" });
    expect(backlog).not.toHaveProperty("boardColumn");
    expect(backlog).not.toHaveProperty("kind");
    const scheduled = migrated("deeds", { id: "s", kind: "scheduled", recurrence: { every: "week", from: "2026-01-01" } }, 2);
    expect(scheduled.dueOn).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(scheduled).not.toHaveProperty("recurrence");
  });

  it("maps the old kinds to a list and a repeat, dropping kind, position, prerequisite and assignee", () => {
    const habit = migrated("deeds", { id: "h", kind: "habit", goalPeriod: "week", prerequisiteId: "p", assigneeId: "m" }, 4);
    expect(habit).toEqual({ id: "h", list: "plan", repeat: "week", coin: "bronze" });
    expect(migrated("deeds", { id: "d", kind: "habit" }, 4)).toMatchObject({ repeat: "day" });
    expect(migrated("deeds", { id: "n", kind: "note", x: 10, y: 20 }, 4)).toEqual({ id: "n", list: "important-not-urgent", repeat: "never", coin: "bronze" });
    expect(migrated("deeds", { id: "s", kind: "scheduled", dueOn: "2026-12-31" }, 4)).toEqual({ id: "s", list: "plan", repeat: "never", dueOn: "2026-12-31", coin: "bronze" });
    expect(migrated("deeds", { id: "o", kind: "one-time", dueOn: "2026-12-31" }, 4)).toEqual({ id: "o", list: "plan", repeat: "never", coin: "bronze" });
  });

  it("leaves rows at the current version alone", () => {
    const row = { id: "x", stage: "private", revision: 2, ownerId: "m1", list: "plan", repeat: "never", coin: "gold" };
    expect(migrated("deeds", row, 8)).toEqual(row);
  });

  it("moves a version-5 backlog deed into the default backlog quadrant and leaves a planned one alone", () => {
    expect(migrated("deeds", { id: "n", list: "backlog", repeat: "never" }, 5)).toMatchObject({ list: "important-not-urgent" });
    expect(migrated("deeds", { id: "p", list: "plan", repeat: "day" }, 5)).toMatchObject({ list: "plan" });
  });

  it("marks every stored claim as a step", () => {
    expect(migrated("claims", { id: "c", sign: -1 }, 1)).toMatchObject({ cause: "step", sign: -1 });
  });
});

describe("removing goals and limits", () => {
  it("drops the goal and limit of a stored deed and the limit of a stored reward", () => {
    const deed = migrated("deeds", { id: "d", list: "plan", repeat: "day", coin: "gold", goal: 3, limit: 5 }, 7);
    expect(deed).toEqual({ id: "d", list: "plan", repeat: "day", coin: "gold" });
    const reward = migrated("rewards", { id: "r", cost: 2, coin: "silver", limit: 1 }, 5);
    expect(reward).toEqual({ id: "r", cost: 2, coin: "silver" });
  });

  it("drops an old one-off flag without turning it into a limit", () => {
    expect(migrated("rewards", { id: "r", cost: 2, oneOff: true }, 3)).not.toHaveProperty("limit");
    expect(migrated("rewards", { id: "r", cost: 2, oneOff: true }, 3)).not.toHaveProperty("oneOff");
  });
});

describe("migrating Belevon amounts to coins", () => {
  it("gives an old deed the coin nearest to its Belevons and drops the bills", () => {
    const coinOfBills = (bills: number) => migrated("deeds", { id: "d", list: "plan", repeat: "day", bills }, 6).coin;
    expect([1, 2, 3, 9, 27, 200].map(coinOfBills)).toEqual(["bronze", "silver", "silver", "gold", "unique", "unique"]);
    expect(migrated("deeds", { id: "d", list: "plan", repeat: "day", bills: 3 }, 6)).not.toHaveProperty("bills");
  });

  it("counts every old reward price, achievement bonus, offer and ledger amount in bronze", () => {
    expect(migrated("rewards", { id: "r", cost: 8 }, 4)).toMatchObject({ cost: 8, coin: "bronze" });
    expect(migrated("achievements", { id: "a", bonusPerLevel: 2 }, 3)).toMatchObject({ bonusPerLevel: 2, coin: "bronze" });
    expect(migrated("offers", { id: "o", amount: 5, acceptedAt: "2026-01-01" }, 2)).toMatchObject({ amount: 5, coin: "bronze" });
    expect(migrated("ledger", { id: "l", amount: -4 }, 1)).toMatchObject({ amount: -4, coin: "bronze" });
  });
});
