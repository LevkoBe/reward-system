import { describe, expect, it } from "vitest";
import type { Category, Deed } from "../../data/data";
import { claim, review, skip } from "../../commands/commands";
import { deedRow, memoryGroup, nextTime } from "../../commands/__tests__/memoryGroup";
import {
  catalogEntries,
  deedCoinOf,
  deedPriceOf,
  categoryIdOf,
  pickedCategoryFilter,
  uncategorizedId,
  visibleDeeds,
  type CatalogBranch,
  type CatalogLeaf,
} from "../derived";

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

  it("shows a Deed a member skipped among the open ones, since it is not done", () => {
    const group = memoryGroup();
    const skipped = deedRow({ repeat: "never" });
    skip(group.tables, ann, skipped, nextTime());
    expect(visibleDeeds([skipped], ann, group.records())).toEqual({ open: [skipped], done: [] });
  });
});

describe("catalogEntries and metrics", () => {
  const categories = [
    categoryRow("home"),
    categoryRow("kitchen", "home"),
    categoryRow("shop", undefined, "spend"),
    categoryRow("orphan", "deleted"),
  ];
  const uncategorizedLabel = "Uncategorized";

  function leafOf(deed: Deed): CatalogLeaf {
    return { value: deed.id, label: deed.name };
  }

  it("nests earn categories by parent, with Deeds as leaves, and drops empty branches", () => {
    const dishes = deedRow({ categoryId: "kitchen" });
    const entries = catalogEntries(categories, "earn", [dishes], leafOf, uncategorizedLabel);
    expect(entries).toHaveLength(1);
    expect(entries[0].label).toBe("home");
    const [kitchen] = (entries[0] as CatalogBranch).items as { label: string; items: CatalogLeaf[] }[];
    expect(kitchen.label).toBe("kitchen");
    expect(kitchen.items).toEqual([leafOf(dishes)]);
    expect(catalogEntries(categories, "earn", [], leafOf, uncategorizedLabel)).toEqual([]);
  });

  it("gathers Deeds with no category, another side's category or an orphaned one in a last Uncategorized branch", () => {
    const dishes = deedRow({ categoryId: "kitchen" });
    const loose = deedRow({ categoryId: undefined });
    const onSpendSide = deedRow({ categoryId: "shop" });
    const orphaned = deedRow({ categoryId: "orphan" });
    const entries = catalogEntries(categories, "earn", [loose, dishes, onSpendSide, orphaned], leafOf, uncategorizedLabel);
    expect(entries.map((entry) => entry.label)).toEqual(["home", uncategorizedLabel]);
    expect(entries.map(categoryIdOf)).toEqual(["home", undefined]);
    expect(entries[1].items).toEqual([loose, onSpendSide, orphaned].map(leafOf));
  });

  it("picks only uncategorized Deeds with the Uncategorized filter, and only categorized ones with a category", () => {
    const pick = (categoryId: string | undefined, pickedId: string) =>
      pickedCategoryFilter([pickedId], categories, "earn")(categoryId);
    expect([undefined, "orphan", "shop", "kitchen"].map((id) => pick(id, uncategorizedId))).toEqual([true, true, true, false]);
    expect([undefined, "orphan", "kitchen"].map((id) => pick(id, "home"))).toEqual([false, false, true]);
  });

  it("counts approved steps and open claims, whatever the Deed's coin", () => {
    const group = memoryGroup();
    const dishes = deedRow({ coin: "silver", repeat: "never" });
    const homework = deedRow({ coin: "gold" });
    approve(group, ann, dishes);
    approve(group, ann, dishes);
    approve(group, ann, homework);
    claim(group.tables, group.records(), ann, homework, 1, nextTime());
    const records = group.records();
    expect(records.deedMetrics(dishes, ann)).toEqual({ done: 2, pending: 0, completions: 2 });
    expect(records.deedMetrics(homework, ann)).toEqual({ done: 1, pending: 1, completions: 1 });
  });
});

describe("deedMetrics of a deed nobody reviews", () => {
  it("counts completions of an unpaid or self-paid deed as done at once, and keeps a deed waiting for the mentor pending", () => {
    const group = memoryGroup();
    const unpaid = deedRow({ ownerId: ann, origin: "written", payer: "nobody", stage: "private", requestedPayer: "nobody" });
    const selfPaid = deedRow({ ownerId: ann, origin: "written", payer: "nobody", stage: "sponsored", requestedPayer: "owner" });
    const awaiting = deedRow({ ownerId: ann, origin: "written", payer: "nobody", stage: "published", requestedPayer: "bank" });
    for (const deed of [unpaid, selfPaid, awaiting]) claim(group.tables, group.records(), ann, deed, 1, nextTime());
    const records = group.records();
    expect(records.deedMetrics(unpaid, ann)).toEqual({ done: 1, pending: 0, completions: 1 });
    expect(records.deedMetrics(selfPaid, ann)).toEqual({ done: 1, pending: 0, completions: 1 });
    expect(records.deedMetrics(awaiting, ann)).toEqual({ done: 0, pending: 1, completions: 0 });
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
    expect(records.deedMetrics(dishes, ann, "week", thisWeek).done).toBe(0);
    expect(records.deedMetrics(dishes, ann, "week", lastWeek).done).toBe(1);
  });
});

describe("deed prices", () => {
  it("pays one coin of the deed's kind, or nothing for a deed nobody pays for", () => {
    expect(deedPriceOf({ coin: "gold" })).toEqual({ count: 1, coin: "gold" });
    expect(deedPriceOf({ coin: "none" }).count).toBe(0);
  });

  it("turns a price back into the deed's coin choice", () => {
    expect(deedCoinOf(deedPriceOf({ coin: "silver" }))).toBe("silver");
    expect(deedCoinOf(deedPriceOf({ coin: "none" }))).toBe("none");
  });
});
