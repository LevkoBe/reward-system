import { describe, expect, it } from "vitest";
import type { Category, Deed } from "../../data/data";
import { claim, review } from "../../commands/commands";
import { deedRow, memoryGroup, nextTime } from "../../commands/__tests__/memoryGroup";
import { catalogEntries, lifetimeEarned, visibleDeeds, type CatalogBranch, type CatalogLeaf } from "../derived";

const ann = "ann";
const bob = "bob";

function approve(group: ReturnType<typeof memoryGroup>, memberId: string, deed: Deed) {
  claim(group.tables, group.records(), memberId, deed, 1, nextTime());
  review(group.tables, group.claims[group.claims.length - 1], deed, "approved", { at: nextTime() });
}

function categoryRow(id: string, parentId?: string, side: "earn" | "spend" = "earn"): Category {
  return { id, name: id, parentId, side, icon: "star" } as Category;
}

describe("visibleDeeds", () => {
  it("an approved one-time Deed moves to Done for that member only", () => {
    const group = memoryGroup();
    const quest = deedRow({ repeat: "never" });
    approve(group, ann, quest);
    expect(visibleDeeds([quest], ann, group.records())).toEqual({ open: [], done: [quest] });
    expect(visibleDeeds([quest], bob, group.records())).toEqual({ open: [quest], done: [] });
  });

  it("a pending claim finishes a one-time Deed, and taking it back reopens it", () => {
    const group = memoryGroup();
    const quest = deedRow({ repeat: "never" });
    claim(group.tables, group.records(), ann, quest, 1, nextTime());
    expect(visibleDeeds([quest], ann, group.records())).toEqual({ open: [], done: [quest] });
    claim(group.tables, group.records(), ann, quest, -1, nextTime());
    expect(visibleDeeds([quest], ann, group.records())).toEqual({ open: [quest], done: [] });
  });

  it("a rejected claim leaves a one-time Deed open", () => {
    const group = memoryGroup();
    const quest = deedRow({ repeat: "never" });
    claim(group.tables, group.records(), ann, quest, 1, nextTime());
    review(group.tables, group.claims[group.claims.length - 1], quest, "rejected", { at: nextTime() });
    expect(visibleDeeds([quest], ann, group.records()).open).toEqual([quest]);
  });

  it("leaves out archived Deeds and the Deeds a member hid", () => {
    const group = memoryGroup();
    const archived = deedRow({ archived: true });
    const hidden = deedRow();
    const shown = deedRow();
    expect(visibleDeeds([archived, hidden, shown], ann, group.records(), new Set([hidden.id])).open).toEqual([shown]);
    expect(visibleDeeds([hidden], bob, group.records()).open).toEqual([hidden]);
  });
});

describe("catalogEntries and metrics", () => {
  const categories = [categoryRow("home"), categoryRow("kitchen", "home"), categoryRow("shop", undefined, "spend")];

  function leafOf(deed: Deed): CatalogLeaf {
    return { value: deed.id, label: deed.name };
  }

  it("nests earn categories by parent, with Deeds as leaves, and drops empty branches", () => {
    const dishes = deedRow({ categoryId: "kitchen" });
    const entries = catalogEntries(categories, "earn", [dishes], leafOf);
    expect(entries).toHaveLength(1);
    expect(entries[0].label).toBe("home");
    const [kitchen] = (entries[0] as CatalogBranch).items as { label: string; items: CatalogLeaf[] }[];
    expect(kitchen.label).toBe("kitchen");
    expect(kitchen.items).toEqual([leafOf(dishes)]);
    expect(catalogEntries(categories, "earn", [], leafOf)).toEqual([]);
  });

  it("puts a Deed without a category of its side at the root, after the categories", () => {
    const dishes = deedRow({ categoryId: "kitchen" });
    const loose = deedRow({ categoryId: undefined });
    const entries = catalogEntries(categories, "earn", [loose, dishes], leafOf);
    expect(entries.map((entry) => entry.label)).toEqual(["home", loose.name]);
  });

  it("leaf metrics are copper values, so branches summing them add coins of different kinds", () => {
    const group = memoryGroup();
    const dishes = deedRow({ coin: "silver", goal: 5, repeat: "never" });
    const homework = deedRow({ coin: "gold" });
    approve(group, ann, dishes);
    approve(group, ann, dishes);
    approve(group, ann, homework);
    claim(group.tables, group.records(), ann, homework, 1, nextTime());
    const records = group.records();
    const dishMetrics = records.deedMetrics(dishes, ann);
    const homeworkMetrics = records.deedMetrics(homework, ann);
    expect(dishMetrics).toEqual({ value: 18, pending: 0, pendingCount: 0, goal: 45, completions: 2 });
    expect(homeworkMetrics).toEqual({ value: 27, pending: 27, pendingCount: 1, goal: undefined, completions: 1 });
    expect(dishMetrics.value + homeworkMetrics.value).toBe(lifetimeEarned(ann, group.ledger).copperValue());
  });
});

describe("deedMetrics dated by completion", () => {
  it("counts an approval in the period the Deed was completed in", () => {
    const group = memoryGroup();
    const dishes = deedRow({ coin: "gold" });
    const lastWeek = new Date(2026, 2, 2, 12);
    const thisWeek = new Date(2026, 2, 11, 12);
    claim(group.tables, group.records(), ann, dishes, 1, lastWeek.toISOString());
    review(group.tables, group.claims[0], dishes, "approved", { at: thisWeek.toISOString() });
    const records = group.records();
    expect(records.deedMetrics(dishes, ann, "week", thisWeek).value).toBe(0);
    expect(records.deedMetrics(dishes, ann, "week", lastWeek).value).toBe(27);
  });
});
