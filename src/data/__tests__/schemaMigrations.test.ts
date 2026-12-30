import { describe, expect, it } from "vitest";
import { schema } from "../schema";

function migrated(tableName: "deeds" | "rewards" | "achievements" | "claims" | "ledger" | "exchanges" | "profiles", storedRow: Record<string, unknown>, storedVersion: number) {
  return schema[tableName].options.migrate!(storedRow, storedVersion)!;
}

const storeFunding = { origin: "written", payer: "bank", requestedPayer: "bank" };

describe("choosing who pays", () => {
  it("asks the bank for a published deed, keeps the author paying for a sponsored one and leaves a private one unpaid", () => {
    const writtenDeed = { id: "d", ownerId: "m1", revision: 1, origin: "written", payer: "nobody" };
    expect(migrated("deeds", { ...writtenDeed, stage: "published", sponsoring: false }, 11)).toMatchObject({ stage: "published", requestedPayer: "bank" });
    expect(migrated("deeds", { ...writtenDeed, stage: "sponsored", sponsoring: true }, 11)).toMatchObject({ stage: "sponsored", requestedPayer: "owner" });
    expect(migrated("deeds", { ...writtenDeed, stage: "private", sponsoring: true }, 11)).toMatchObject({ stage: "private", requestedPayer: "nobody" });
    expect(migrated("deeds", { ...writtenDeed, stage: "published" }, 11)).not.toHaveProperty("sponsoring");
  });

  it("marks store entries and store copies as paid by the bank, which they ignore", () => {
    expect(migrated("deeds", { id: "p", stage: "public", revision: 0, origin: "written", payer: "bank", sponsoring: false }, 11)).toMatchObject({ requestedPayer: "bank" });
    expect(migrated("deeds", { id: "c", ownerId: "m1", stage: "private", revision: 0, origin: "store", payer: "sponsor", sponsorId: "m2" }, 11)).toMatchObject({ requestedPayer: "bank" });
  });
});

describe("adding the time estimate and the sponsor choice", () => {
  it("keeps an unpublished deed unsponsored and without an estimate", () => {
    const deed = migrated("deeds", { id: "d", ownerId: "m1", stage: "private", revision: 0, origin: "written", payer: "nobody" }, 9);
    expect(deed).toMatchObject({ requestedPayer: "nobody" });
    expect(deed).not.toHaveProperty("estimate");
  });

  it("turns an estimate stored with its unit into minutes", () => {
    const inHours = migrated("deeds", { id: "d", stage: "private", revision: 0, estimate: 2, estimateUnit: "hour" }, 10);
    expect(inHours).toMatchObject({ estimate: 120 });
    expect(inHours).not.toHaveProperty("estimateUnit");
    expect(migrated("deeds", { id: "d", stage: "private", revision: 0, estimate: 1, estimateUnit: "day" }, 10)).toMatchObject({ estimate: 1440 });
    expect(migrated("deeds", { id: "d", stage: "private", revision: 0, estimateUnit: "minute" }, 10)).not.toHaveProperty("estimateUnit");
  });

  it("keeps a deed its author already sponsors in the store sponsored", () => {
    const deed = migrated("deeds", { id: "d", ownerId: "m1", stage: "sponsored", revision: 1, origin: "written", payer: "nobody" }, 9);
    expect(deed).toMatchObject({ requestedPayer: "owner" });
  });
});

describe("splitting deeds into the store and each player's own", () => {
  it("keeps an ownerless deed as a bank-paid store entry", () => {
    expect(migrated("deeds", { id: "p", stage: "public", revision: 0, repeat: "day", coin: "gold" }, 8)).toMatchObject({
      origin: "written",
      payer: "bank",
    });
  });

  it("makes an owned deed the owner's own unpaid deed and cuts its link to the deed it edited", () => {
    const draft = migrated("deeds", { id: "d", ownerId: "m1", stage: "private", revision: 1, replacesId: "p", repeat: "day", coin: "gold" }, 8);
    expect(draft).toMatchObject({ ownerId: "m1", origin: "written", payer: "nobody" });
    expect(draft).not.toHaveProperty("replacesId");
  });
});

describe("migrating catalog rows to public items", () => {
  it("makes stored deeds, rewards and achievements public, dropping the sponsorship fields", () => {
    for (const tableName of ["deeds", "rewards", "achievements"] as const) {
      const row = migrated(tableName, { id: "x", name: "X", rule: { type: "manual", levels: [1] }, funding: "bank", pricing: "actual", creatorId: "m1" }, 2);
      expect(row).toMatchObject({ stage: "public", revision: 0 });
      expect(row).not.toHaveProperty("funding");
      expect(row).not.toHaveProperty("creatorId");
    }
  });

  it("makes an old backlog deed an undated one-time deed and gives a scheduled deed a due date", () => {
    const backlog = migrated("deeds", { id: "n", kind: "backlog", boardColumn: "next", order: 5 }, 2);
    expect(backlog).toMatchObject({ repeat: "never" });
    expect(backlog).not.toHaveProperty("dueOn");
    expect(backlog).not.toHaveProperty("boardColumn");
    expect(backlog).not.toHaveProperty("kind");
    const scheduled = migrated("deeds", { id: "s", kind: "scheduled", recurrence: { every: "week", from: "2026-01-01" } }, 2);
    expect(scheduled.dueOn).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(scheduled).not.toHaveProperty("recurrence");
  });

  it("maps the old kinds to a repeat, dropping kind, position, prerequisite and assignee", () => {
    const habit = migrated("deeds", { id: "h", kind: "habit", goalPeriod: "week", prerequisiteId: "p", assigneeId: "m" }, 4);
    expect(habit).toEqual({ id: "h", repeat: "week", coin: "bronze", ...storeFunding });
    expect(migrated("deeds", { id: "d", kind: "habit" }, 4)).toMatchObject({ repeat: "day" });
    expect(migrated("deeds", { id: "n", kind: "note", x: 10, y: 20 }, 4)).toEqual({ id: "n", repeat: "never", coin: "bronze", ...storeFunding });
    expect(migrated("deeds", { id: "s", kind: "scheduled", dueOn: "2026-12-31" }, 4)).toEqual({ id: "s", repeat: "never", dueOn: "2026-12-31", coin: "bronze", ...storeFunding });
    expect(migrated("deeds", { id: "o", kind: "one-time", dueOn: "2026-12-31" }, 4)).toEqual({ id: "o", repeat: "never", coin: "bronze", ...storeFunding });
  });

  it("leaves rows at the current version alone", () => {
    const row = { id: "x", stage: "private", revision: 2, ownerId: "m1", origin: "store", payer: "sponsor", sponsorId: "m2", repeat: "never", coin: "gold", estimate: 90, requestedPayer: "bank" };
    expect(migrated("deeds", row, 14)).toEqual(row);
  });

  it("drops the list of a version-12 deed, so a backlog deed becomes an undated one-time deed", () => {
    expect(migrated("deeds", { id: "n", list: "important-urgent", repeat: "never" }, 12)).toEqual({ id: "n", repeat: "never" });
    expect(migrated("deeds", { id: "p", repeat: "day" }, 12)).toEqual({ id: "p", repeat: "day" });
  });

  it("drops the day a version-13 deed was scheduled for", () => {
    expect(migrated("deeds", { id: "t", repeat: "week", doOn: "2026-12-14" }, 13)).toEqual({ id: "t", repeat: "week" });
  });

  it("marks every stored claim as a step", () => {
    expect(migrated("claims", { id: "c", sign: -1 }, 1)).toMatchObject({ cause: "step", sign: -1 });
  });
});

describe("removing goals and limits", () => {
  it("drops the goal and limit of a stored deed and the limit of a stored reward", () => {
    const deed = migrated("deeds", { id: "d", repeat: "day", coin: "gold", goal: 3, limit: 5 }, 7);
    expect(deed).toEqual({ id: "d", repeat: "day", coin: "gold", ...storeFunding });
    const reward = migrated("rewards", { id: "r", cost: 2, coin: "silver", limit: 1 }, 5);
    expect(reward).toEqual({ id: "r", cost: 2, coin: "silver" });
  });

  it("drops an old one-off flag without turning it into a limit", () => {
    expect(migrated("rewards", { id: "r", cost: 2, oneOff: true }, 3)).not.toHaveProperty("limit");
    expect(migrated("rewards", { id: "r", cost: 2, oneOff: true }, 3)).not.toHaveProperty("oneOff");
  });
});

describe("migrating achievement bonuses to a rate", () => {
  it("replaces an old bonus per level and its coin with the default rate", () => {
    const achievement = migrated("achievements", { id: "a", rule: { type: "streak", levels: [3] }, bonusPerLevel: 2, coin: "silver" }, 4);
    expect(achievement).toMatchObject({ bonusRate: 10 });
    expect(achievement).not.toHaveProperty("bonusPerLevel");
    expect(achievement).not.toHaveProperty("coin");
  });
});

describe("retiring achievements that count categories", () => {
  it.each([
    { type: "countIn", categoryId: "c", levels: [3] },
    { type: "trials", categoryId: "c", levels: [3] },
    { type: "count", scope: "eachCategory", levels: [3] },
    { type: "distinct", of: "categories", levels: [3] },
  ])("drops one with the rule $type", (rule) => {
    expect(migrated("achievements", { id: "a", rule, bonusRate: 10 }, 5)).toBeUndefined();
  });

  it.each([
    { type: "count", scope: "eachDeed", levels: [3] },
    { type: "distinct", of: "deeds", levels: [3] },
    { type: "manual", levels: [1] },
  ])("keeps one with the rule $type", (rule) => {
    expect(migrated("achievements", { id: "a", rule, bonusRate: 10 }, 5)).toEqual({ id: "a", rule, bonusRate: 10 });
  });
});

describe("counting streaks in each deed's own periods", () => {
  const migratedRule = (rule: object) => migrated("achievements", { id: "a", rule, bonusRate: 10 }, 6)?.rule;

  it("lets an old streak rule look at each deed", () => {
    expect(migratedRule({ type: "streak", levels: [7] })).toEqual({ type: "streak", scope: "eachDeed", levels: [7] });
  });

  it("turns the days of a parallel-streaks rule into its streak length", () => {
    expect(migratedRule({ type: "parallelStreaks", days: 7, levels: [2] })).toEqual({ type: "parallelStreaks", streakLength: 7, levels: [2] });
  });

  it("drops an achievement for won bets", () => {
    expect(migratedRule({ type: "betsWon", levels: [1] })).toBeUndefined();
  });
});

describe("migrating Belevon amounts to coins", () => {
  it("gives an old deed the coin nearest to its Belevons and drops the bills", () => {
    const coinOfBills = (bills: number) => migrated("deeds", { id: "d", repeat: "day", bills }, 6).coin;
    expect([1, 2, 3, 9, 27, 200].map(coinOfBills)).toEqual(["bronze", "silver", "silver", "gold", "unique", "unique"]);
    expect(migrated("deeds", { id: "d", repeat: "day", bills: 3 }, 6)).not.toHaveProperty("bills");
  });

  it("counts every old reward price and ledger amount in bronze", () => {
    expect(migrated("rewards", { id: "r", cost: 8 }, 4)).toMatchObject({ cost: 8, coin: "bronze" });
    expect(migrated("ledger", { id: "l", amount: -4 }, 1)).toMatchObject({ amount: -4, coin: "bronze" });
  });
});

describe("storing each exchange's fee", () => {
  it("gives an old exchange a fee of one received coin, so it still yields what it showed", () => {
    expect(migrated("exchanges", { id: "e", from: "silver", to: "bronze", giveCount: 2 }, 1)).toMatchObject({ fee: 3 });
    expect(migrated("exchanges", { id: "e", from: "gold", to: "copper", giveCount: 1 }, 1)).toMatchObject({ fee: 1 });
  });
});

describe("deed drafts", () => {
  it("lose the price they were given before drafts had none, while published deeds and store copies keep theirs", () => {
    const written = { id: "d", ownerId: "m1", revision: 0, origin: "written", payer: "nobody", requestedPayer: "nobody", coin: "bronze" };
    expect(migrated("deeds", { ...written, stage: "private" }, 14)).toMatchObject({ coin: "none" });
    expect(migrated("deeds", { ...written, stage: "published", requestedPayer: "bank" }, 14)).toMatchObject({ coin: "bronze" });
    expect(migrated("deeds", { ...written, stage: "private", origin: "store", payer: "bank" }, 14)).toMatchObject({ coin: "bronze" });
  });
});

describe("a warrior symbol per coin", () => {
  it("gives every coin the one symbol a profile had", () => {
    const profile = migrated("profiles", { id: "p", memberId: "m1", symbol: "🦊", color: "#f80" }, 1);
    expect(profile).toEqual({ id: "p", memberId: "m1", color: "#f80", copperSymbol: "🦊", bronzeSymbol: "🦊", silverSymbol: "🦊", goldSymbol: "🦊", uniqueSymbol: "🦊" });
  });

  it("leaves a profile without a symbol on the defaults", () => {
    expect(migrated("profiles", { id: "p", memberId: "m1" }, 1)).toEqual({ id: "p", memberId: "m1" });
  });
});
