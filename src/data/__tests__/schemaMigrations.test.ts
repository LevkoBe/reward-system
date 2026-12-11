import { describe, expect, it } from "vitest";
import { schema } from "../schema";

function migrated(tableName: "deeds" | "rewards" | "achievements" | "claims", storedRow: Record<string, unknown>, storedVersion: number) {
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
    expect(habit).toEqual({ id: "h", list: "plan", repeat: "week" });
    expect(migrated("deeds", { id: "d", kind: "habit" }, 4)).toMatchObject({ repeat: "day" });
    expect(migrated("deeds", { id: "n", kind: "note", x: 10, y: 20 }, 4)).toEqual({ id: "n", list: "important-not-urgent", repeat: "never" });
    expect(migrated("deeds", { id: "s", kind: "scheduled", dueOn: "2026-12-31" }, 4)).toEqual({ id: "s", list: "plan", repeat: "never", dueOn: "2026-12-31" });
    expect(migrated("deeds", { id: "o", kind: "one-time", dueOn: "2026-12-31" }, 4)).toEqual({ id: "o", list: "plan", repeat: "never" });
  });

  it("leaves rows at the current version alone", () => {
    const row = { id: "x", stage: "private", revision: 2, ownerId: "m1", list: "plan", repeat: "never" };
    expect(migrated("deeds", row, 5)).toEqual(row);
  });

  it("moves a version-5 backlog deed into the default backlog quadrant and leaves a planned one alone", () => {
    expect(migrated("deeds", { id: "n", list: "backlog", repeat: "never" }, 5)).toMatchObject({ list: "important-not-urgent" });
    expect(migrated("deeds", { id: "p", list: "plan", repeat: "day" }, 5)).toMatchObject({ list: "plan" });
  });

  it("marks every stored claim as a step", () => {
    expect(migrated("claims", { id: "c", sign: -1 }, 1)).toMatchObject({ cause: "step", sign: -1 });
  });
});
