import { describe, expect, it } from "vitest";
import { claim } from "../../commands/commands";
import { deedRow, memoryGroup } from "../../commands/__tests__/memoryGroup";
import type { Achievement, Category, Deed, Member } from "../../data/data";
import { copperValueOfEntry, owedBonuses, type OwedEntry } from "../../derived/derived";
import { deedPacks, loadSeed, rewardPacks, type SeedTables } from "../seed";

type StoredRow = { id: string } & Record<string, unknown>;
type Group = ReturnType<typeof memoryGroup>;

const player = { id: "player", name: "Player", role: "player" } as Member;
const firstDay = new Date(2026, 0, 5, 18);
const monthDays = 30;
const maxBonusShare = 0.2;

function memoryTable(rows: StoredRow[]) {
  return {
    insert: (newRow: object) => {
      const row = { ...newRow, id: `row-${rows.length}` };
      rows.push(row);
      return row;
    },
  };
}

function seededCatalog() {
  const categories: StoredRow[] = [];
  const achievements: StoredRow[] = [];
  const tables = {
    categories: memoryTable(categories),
    achievements: memoryTable(achievements),
    deeds: memoryTable([]),
    rewards: memoryTable([]),
  } as unknown as SeedTables;
  loadSeed("en", tables, [...deedPacks, ...rewardPacks].map(({ id }) => id));
  return { categories: categories as unknown as Category[], achievements: achievements as unknown as Achievement[] };
}

function copperDeedIn(categories: readonly Category[], categoryName: string, repeat: Deed["repeat"]): Deed {
  const category = categories.find((candidate) => candidate.name === categoryName)!;
  return deedRow({ ownerId: player.id, categoryId: category.id, coin: "copper", repeat });
}

function dayAfter(dayCount: number): Date {
  return new Date(firstDay.getFullYear(), firstDay.getMonth(), firstDay.getDate() + dayCount, firstDay.getHours());
}

function approveOn(group: Group, deed: Deed, day: Date): void {
  const at = new Date(day.getTime() + group.claims.length * 1000).toISOString();
  claim(group.tables, group.records(), player.id, deed, 1, at);
  group.reviewBatch(player.id, [deed], "approved", { at });
}

function averageMonths(monthCount: number) {
  const catalog = seededCatalog();
  const habit = copperDeedIn(catalog.categories, "Habits", "day");
  const chore = copperDeedIn(catalog.categories, "Chores", "week");
  const practice = copperDeedIn(catalog.categories, "Learning", "week");
  const quest = copperDeedIn(catalog.categories, "Quests", "never");
  const group = memoryGroup();
  for (let month = 0; month < monthCount; month += 1) {
    const monthStart = month * monthDays;
    for (let day = 0; day < monthDays; day += 1) {
      const date = dayAfter(monthStart + day);
      approveOn(group, habit, date);
      if ([3, 13, 23].includes(day)) approveOn(group, chore, date);
      if ([8, 22].includes(day)) approveOn(group, practice, date);
      if (day === 15) approveOn(group, quest, date);
    }
  }
  const now = dayAfter(monthCount * monthDays - 1);
  const progress = {
    members: [player],
    catalog: { ...catalog, deeds: [habit, chore, practice, quest] },
    records: group.records(),
    offers: group.offerRecords(),
    ledger: group.ledger,
  };
  return { earned: copperOf(group.ledger), bonuses: owedBonuses(progress, now) };
}

function copperOf(entries: readonly Pick<OwedEntry, "amount" | "coin">[]): number {
  return entries.reduce((total, entry) => total + copperValueOfEntry(entry), 0);
}

function bonusBreakdown(bonuses: readonly OwedEntry[]): string {
  return bonuses.map((bonus) => `${bonus.note} L${bonus.level}: ${bonus.amount} ${bonus.coin}`).join("\n");
}

describe("the seed economy", () => {
  it.each([
    ["an average month", 1],
    ["an average year", 12],
  ])("pays at most a fifth of the deed income as bonuses in %s", (_, monthCount) => {
    const { earned, bonuses } = averageMonths(monthCount);
    expect(earned).toBe(36 * monthCount);
    expect(copperOf(bonuses), bonusBreakdown(bonuses)).toBeLessThanOrEqual(earned * maxBonusShare);
  });
});
