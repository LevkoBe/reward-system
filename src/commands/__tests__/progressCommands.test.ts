import { describe, expect, it } from "vitest";
import type { Achievement, Category, Deed, Member } from "../../data/data";
import { isUnlocked, MemberAchievements, owedBonuses, deedEvents } from "../../derived/derived";
import type { AchievementRule } from "../../rules/rules";
import { claim, grant, settle } from "../commands";
import { deedRow, memoryGroup, rewardRow } from "./memoryGroup";

const ann = { id: "ann", name: "Ann", role: "player" } as Member;
const chores = { id: "chores", name: "Chores", side: "earn", icon: "star" } as Category;
const firstDay = new Date(2026, 2, 2, 18);

type Group = ReturnType<typeof memoryGroup>;

function dayAfter(start: Date, dayCount: number): Date {
  return new Date(start.getFullYear(), start.getMonth(), start.getDate() + dayCount, start.getHours());
}

function approveOn(group: Group, deed: Deed, day: Date): void {
  claim(group.tables, group.records(), ann.id, deed, 1, day.toISOString());
  group.reviewBatch(ann.id, [deed], "approved", { at: day.toISOString() });
}

function approveDays(group: Group, deed: Deed, pattern: string): Date {
  [...pattern].forEach((mark, index) => {
    if (mark === "x") approveOn(group, deed, dayAfter(firstDay, index));
  });
  return dayAfter(firstDay, pattern.length - 1);
}

function achievementRow(id: string, rule: AchievementRule, bonusRate = 100): Achievement {
  return { id, name: id, icon: "star", rule, bonusRate, stage: "public", revision: 0 } as unknown as Achievement;
}

function progressOf(group: Group, deeds: Deed[], achievements: Achievement[], now: Date) {
  const catalog = { deeds, achievements };
  return { members: [ann], catalog, records: group.records(), ledger: group.ledger, now };
}

function settleNow(group: Group, deeds: Deed[], achievements: Achievement[], now: Date): number {
  const owed = owedBonuses(progressOf(group, deeds, achievements, now), now);
  settle(group.tables, owed, now.toISOString());
  return owed.length;
}

function achievementsOf(group: Group, deeds: Deed[], achievements: Achievement[], now: Date): MemberAchievements {
  const catalog = { deeds, achievements };
  const events = deedEvents(group.records().claimsInState("approved", ann.id));
  return new MemberAchievements(events, catalog, group.ledger, now);
}

const bonusesOf = (group: Group) => group.ledger.filter((entry) => entry.type === "bonus");

describe("settle", () => {
  it("writes nothing the second time it runs", () => {
    const group = memoryGroup();
    const exercise = deedRow({ ownerId: ann.id, categoryId: chores.id, coin: "bronze" });
    const keeper = achievementRow("keeper", { type: "streak", scope: "eachDeed", levels: [3, 7] });
    const now = approveDays(group, exercise, "xxxxx");

    expect(settleNow(group, [exercise], [keeper], now)).toBeGreaterThan(0);
    const ledgerAfterFirstRun = [...group.ledger];
    expect(settleNow(group, [exercise], [keeper], now)).toBe(0);
    expect(group.ledger).toEqual(ledgerAfterFirstRun);
  });

  it("pays two streak bonuses when a streak crosses 3 and then 5 days, each a share of the deed's price times the streak", () => {
    const group = memoryGroup();
    const exercise = deedRow({ ownerId: ann.id, categoryId: chores.id, coin: "silver" });
    settleNow(group, [exercise], [], approveDays(group, exercise, "xx"));
    expect(bonusesOf(group)).toEqual([]);

    settleNow(group, [exercise], [], approveDays(group, exercise, "--xxx"));
    expect(bonusesOf(group).map((entry) => [entry.level, entry.amount, entry.coin])).toEqual([
      [1, 1, "copper"],
      [2, 2, "copper"],
    ]);
  });

  it("pays an achievement bonus once per level reached, its rate times the level's target in copper", () => {
    const group = memoryGroup();
    const exercise = deedRow({ ownerId: ann.id, categoryId: chores.id });
    const keeper = achievementRow("keeper", { type: "streak", scope: "eachDeed", levels: [2, 4] }, 150);
    settleNow(group, [exercise], [keeper], approveDays(group, exercise, "xxxx"));
    const achievementBonuses = bonusesOf(group).filter((entry) => entry.achievementId === keeper.id);
    expect(achievementBonuses.map((entry) => [entry.level, entry.amount, entry.coin])).toEqual([
      [1, 3, "copper"],
      [2, 6, "copper"],
    ]);
  });
});

describe("streaks with the freeze rule", () => {
  const keeper = achievementRow("keeper", { type: "streak", scope: "eachDeed", levels: [4] });

  it("keeps a streak over a gap within the allowance", () => {
    const group = memoryGroup();
    const exercise = deedRow({ ownerId: ann.id, categoryId: chores.id });
    const now = approveDays(group, exercise, "xxx-x");
    expect(achievementsOf(group, [exercise], [keeper], now).progressOf(keeper)).toMatchObject({ level: 1, measure: 4 });
  });

  it("breaks a streak on a gap past the allowance", () => {
    const group = memoryGroup();
    const exercise = deedRow({ ownerId: ann.id, categoryId: chores.id });
    const now = approveDays(group, exercise, "xxx--x");
    expect(achievementsOf(group, [exercise], [keeper], now).progressOf(keeper)).toMatchObject({ level: 0, measure: 3 });
  });
});

describe("streaks in the deed's own periods", () => {
  const keeper = achievementRow("keeper", { type: "streak", scope: "eachDeed", levels: [3] });
  const streakAfter = (deed: Deed, pattern: string) => {
    const group = memoryGroup();
    const now = approveDays(group, deed, pattern);
    return achievementsOf(group, [deed], [keeper], now).progressOf(keeper).measure;
  };

  it("counts a weekly deed once per week, however often it was done", () => {
    const weekly = deedRow({ ownerId: ann.id, repeat: "week" });
    expect(streakAfter(weekly, "xx------x------x")).toBe(3);
  });

  it("forgives one missed week and breaks on two", () => {
    const weekly = deedRow({ ownerId: ann.id, repeat: "week" });
    expect(streakAfter(weekly, "x-------------x")).toBe(2);
    expect(streakAfter(weekly, "x--------------------x")).toBe(1);
  });

  it("counts a custom deed once per scheduled day", () => {
    const mondayWednesdayFriday = deedRow({ ownerId: ann.id, repeat: "custom", schedule: "0 0 * * 1,3,5" });
    expect(streakAfter(mondayWednesdayFriday, "x-x-x--x")).toBe(4);
  });

  it("pays the streak bonus of a weekly deed after three weeks", () => {
    const group = memoryGroup();
    const weekly = deedRow({ ownerId: ann.id, repeat: "week", coin: "silver" });
    settleNow(group, [weekly], [], approveDays(group, weekly, "x------x------x"));
    expect(bonusesOf(group).map((entry) => entry.level)).toEqual([1]);
  });
});

describe("achievements on chosen deeds", () => {
  const [finish, restart, other] = ["finish", "restart", "other"].map((id) => deedRow({ id, ownerId: ann.id }));

  function groupWithEachDeedDone(): Group {
    const group = memoryGroup();
    approveDays(group, finish, "xx");
    approveDays(group, restart, "x");
    approveDays(group, other, "xxxx");
    return group;
  }

  it("adds up the completions of the chosen deeds only, and links the achievement to each of them", () => {
    const pivot = achievementRow("pivot", { type: "count", scope: "chosenDeeds", deedIds: [finish.id, restart.id], levels: [3, 9] });
    const achievements = achievementsOf(groupWithEachDeedDone(), [finish, restart, other], [pivot], dayAfter(firstDay, 4));
    expect(achievements.progressOf(pivot)).toMatchObject({ level: 1, measure: 3 });
    expect([finish, restart, other].map((deed) => achievements.linkedTo(deed).length)).toEqual([1, 1, 0]);
  });

  it("takes the longest streak among the chosen deeds", () => {
    const oracle = achievementRow("oracle", { type: "streak", scope: "chosenDeeds", deedIds: [finish.id, restart.id], levels: [2] });
    const achievements = achievementsOf(groupWithEachDeedDone(), [finish, restart, other], [oracle], dayAfter(firstDay, 4));
    expect(achievements.progressOf(oracle)).toMatchObject({ level: 1, measure: 2 });
  });

  it("counts nothing for a player whose deed isn't chosen", () => {
    const pivot = achievementRow("pivot", { type: "count", scope: "chosenDeeds", deedIds: ["someone-elses"], levels: [1] });
    const achievements = achievementsOf(groupWithEachDeedDone(), [finish], [pivot], dayAfter(firstDay, 4));
    expect(achievements.progressOf(pivot)).toMatchObject({ level: 0, measure: 0 });
  });
});

describe("achievement progress", () => {
  it("points at the first level while no target has started", () => {
    const group = memoryGroup();
    const helper = achievementRow("helper", { type: "count", scope: "eachDeed", levels: [1, 3] });
    expect(achievementsOf(group, [], [helper], firstDay).progressOf(helper)).toEqual({
      level: 0,
      nextAt: 1,
      progress: 0,
      measure: 0,
    });
  });

  it("stays the same when a done deed moves to another category", () => {
    const group = memoryGroup();
    const exercise = deedRow({ ownerId: ann.id, categoryId: chores.id });
    const now = approveDays(group, exercise, "xx");
    const achievements = [
      achievementRow("total", { type: "count", scope: "all", levels: [2] }),
      achievementRow("repeated", { type: "count", scope: "eachDeed", levels: [2] }),
      achievementRow("different", { type: "distinct", levels: [1] }),
    ];
    const levelsWith = (deed: Deed) => {
      const memberAchievements = achievementsOf(group, [deed], achievements, now);
      return achievements.map((achievement) => memberAchievements.progressOf(achievement).level);
    };
    expect(levelsWith(exercise)).toEqual([1, 1, 1]);
    expect(levelsWith({ ...exercise, categoryId: "elsewhere" })).toEqual([1, 1, 1]);
  });
});

describe("gates", () => {
  it("unlock a gated reward exactly at the required level", () => {
    const exercise = deedRow({ ownerId: ann.id, categoryId: chores.id });
    const keeper = achievementRow("keeper", { type: "streak", scope: "eachDeed", levels: [3, 5] });
    const phone = rewardRow({ gateAchievementId: keeper.id, gateLevel: 2 });
    const levelAfter = (pattern: string) => {
      const group = memoryGroup();
      const now = approveDays(group, exercise, pattern);
      const achievements = achievementsOf(group, [exercise], [keeper], now);
      return (achievementId: string) => achievements.levelOf(achievementId);
    };
    expect(isUnlocked(phone, levelAfter("xxxx"))).toBe(false);
    expect(isUnlocked(phone, levelAfter("xxxxx"))).toBe(true);
  });

  it("unlock a reward gated on a granted achievement once the admin grants its level", () => {
    const group = memoryGroup();
    const hero = achievementRow("hero", { type: "manual", levels: [1, 3] });
    const medal = rewardRow({ gateAchievementId: hero.id, gateLevel: 1 });
    const levelNow = () => (id: string) => achievementsOf(group, [], [hero], firstDay).levelOf(id);
    expect(isUnlocked(medal, levelNow())).toBe(false);
    grant(group.tables, hero, ann.id, 0);
    expect(isUnlocked(medal, levelNow())).toBe(true);
  });

  it("pays a granted level its rate times the level number, in copper", () => {
    const group = memoryGroup();
    const hero = achievementRow("hero", { type: "manual", levels: [1, 3] }, 900);
    grant(group.tables, hero, ann.id, 0);
    grant(group.tables, hero, ann.id, 1);
    expect(bonusesOf(group).map((entry) => [entry.level, entry.amount, entry.coin])).toEqual([
      [1, 3, "bronze"],
      [2, 6, "bronze"],
    ]);
  });
});

describe("deed metrics by period", () => {
  it("in week mode count only this week's approvals", () => {
    const group = memoryGroup();
    const exercise = deedRow({ ownerId: ann.id, categoryId: chores.id, coin: "silver", repeat: "week" });
    const sunday = new Date(2026, 2, 8, 12);
    approveOn(group, exercise, sunday);
    const thursday = new Date(2026, 2, 12, 12);
    approveOn(group, exercise, thursday);
    const metrics = group.records().deedMetrics(exercise, ann.id, "week", thursday);
    expect(metrics).toMatchObject({ done: 1, completions: 2 });
    expect(group.records().deedMetrics(exercise, ann.id, "all", thursday)).toMatchObject({ done: 2 });
  });
});

describe("bonuses of an achievement that isn't public", () => {
  it("pays nothing while the achievement is a player's own, then pays every level reached once it's public", () => {
    const group = memoryGroup();
    const exercise = deedRow({ ownerId: ann.id, categoryId: chores.id });
    const keeper = { ...achievementRow("keeper", { type: "streak", scope: "eachDeed", levels: [2, 3] }), stage: "published" } as Achievement;
    const now = approveDays(group, exercise, "xxx");
    settleNow(group, [exercise], [keeper], now);
    expect(bonusesOf(group).filter((entry) => entry.achievementId === keeper.id)).toEqual([]);
    settleNow(group, [exercise], [{ ...keeper, stage: "public" }], now);
    expect(bonusesOf(group).filter((entry) => entry.achievementId === keeper.id).map((entry) => entry.level)).toEqual([1, 2]);
  });

  it("pays no streak bonus for a habit the bank doesn't pay for", () => {
    const group = memoryGroup();
    const ownHabit = deedRow({ ownerId: ann.id, categoryId: chores.id, payer: "nobody" });
    settleNow(group, [ownHabit], [], approveDays(group, ownHabit, "xxxxx"));
    expect(bonusesOf(group)).toEqual([]);
  });
});
