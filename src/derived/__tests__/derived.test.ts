import { describe, expect, it } from "vitest";
import type { Category, Deed } from "../../data/data";
import { claim, review } from "../../commands/commands";
import { deedRow, memoryGroup, nextTime } from "../../commands/__tests__/memoryGroup";
import { catalogEntries, lifetimeEarned, visibleDeeds, type CatalogLeaf } from "../derived";

const ann = "ann";
const bob = "bob";

function approve(group: ReturnType<typeof memoryGroup>, memberId: string, deed: Deed) {
  claim(group.tables, group.records(), memberId, deed, 1, nextTime());
  review(group.tables, group.claims[group.claims.length - 1], deed, "approved", undefined, nextTime());
}

function categoryRow(id: string, parentId?: string, side: "earn" | "spend" = "earn"): Category {
  return { id, name: id, parentId, side, icon: "star" } as Category;
}

describe("visibleDeeds", () => {
  it("a prerequisite hides a Deed until this member has it approved", () => {
    const group = memoryGroup();
    const first = deedRow({ kind: "one-time" });
    const second = deedRow({ prerequisiteId: first.id });
    expect(visibleDeeds([first, second], ann, group.records()).open).toEqual([first]);
    approve(group, ann, first);
    expect(visibleDeeds([first, second], ann, group.records()).open).toContain(second);
    expect(visibleDeeds([first, second], bob, group.records()).open).not.toContain(second);
  });

  it("an approved one-time Deed moves to Done for that member only", () => {
    const group = memoryGroup();
    const quest = deedRow({ kind: "one-time" });
    approve(group, ann, quest);
    expect(visibleDeeds([quest], ann, group.records())).toEqual({ open: [], done: [quest] });
    expect(visibleDeeds([quest], bob, group.records())).toEqual({ open: [quest], done: [] });
  });

  it("hides archived Deeds and Deeds assigned to someone else", () => {
    const group = memoryGroup();
    const archived = deedRow({ archived: true });
    const bobs = deedRow({ assigneeId: bob });
    const anns = deedRow({ assigneeId: ann });
    expect(visibleDeeds([archived, bobs, anns], ann, group.records()).open).toEqual([anns]);
  });

  it("a habit stays open after approval", () => {
    const group = memoryGroup();
    const habit = deedRow({ kind: "habit" });
    approve(group, ann, habit);
    expect(visibleDeeds([habit], ann, group.records()).open).toEqual([habit]);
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
    const [kitchen] = entries[0].items as { label: string; items: CatalogLeaf[] }[];
    expect(kitchen.label).toBe("kitchen");
    expect(kitchen.items).toEqual([leafOf(dishes)]);
    expect(catalogEntries(categories, "earn", [], leafOf)).toEqual([]);
  });

  it("leaf metrics are in Belevons, so branches summing them give Belevons", () => {
    const group = memoryGroup();
    const dishes = deedRow({ bills: 2, goal: 5 });
    const homework = deedRow({ bills: 7 });
    approve(group, ann, dishes);
    approve(group, ann, dishes);
    approve(group, ann, homework);
    claim(group.tables, group.records(), ann, homework, 1, nextTime());
    const records = group.records();
    const dishMetrics = records.deedMetrics(dishes, ann);
    const homeworkMetrics = records.deedMetrics(homework, ann);
    expect(dishMetrics).toEqual({ value: 4, pending: 0, goal: 10, completions: 2 });
    expect(homeworkMetrics).toEqual({ value: 7, pending: 7, goal: undefined, completions: 1 });
    expect(dishMetrics.value + homeworkMetrics.value).toBe(lifetimeEarned(ann, group.ledger));
  });
});
