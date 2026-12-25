import { describe, expect, it, vi } from "vitest";
import { deedRow, memoryTable, rewardRow, storeDeedRow } from "../../commands/__tests__/memoryGroup";
import type { Achievement, Category, Deed, Member, Reward } from "../../data/data";
import { CatalogImporter } from "../CatalogImporter";
import { achievementItemsOf, deedNodesOf, fileCategoriesOf, rewardNodesOf, type FileItem } from "../catalogNodes";

const mentor = { id: "mentor", name: "Mentor", role: "admin" } as Member;
const bob = { id: "bob", name: "Bob", role: "player" } as Member;

function categoryRow(id: string, name: string, side: Category["side"], parentId?: string): Category {
  return { id, name, side, parentId, icon: "star", color: "#123456", order: 0 } as Category;
}

const sourceCategories = [
  categoryRow("chores", "Chores", "earn"),
  categoryRow("kitchen", "Kitchen", "earn", "chores"),
  categoryRow("unused", "Unused", "earn"),
  categoryRow("treats", "Treats", "spend"),
];

const hero = { id: "hero", name: "Hero", icon: "star", rule: { type: "manual", levels: [1, 2] }, bonusRate: 10, stage: "public", revision: 0 } as Achievement;

const sourceDeeds = [
  storeDeedRow({ id: "dishes", name: "Dishes", categoryId: "kitchen", examples: ["Plates", "Pans"], estimate: 20, authorId: "ann" }),
  deedRow({ id: "annsRun", name: "Ann's run", categoryId: "chores", ownerId: "ann", stage: "sponsored", origin: "written", payer: "nobody" }),
  storeDeedRow({ id: "loose", name: "Loose", categoryId: undefined }),
];

const cake = rewardRow({ id: "cake", name: "Cake", categoryId: "treats", gateAchievementId: "hero", gateLevel: 2, examples: ["Cupcake"] });

function throughFile<Content>(content: Content): Content {
  return JSON.parse(JSON.stringify(content)) as Content;
}

const deedNodes = () => throughFile(deedNodesOf(sourceDeeds, sourceCategories, "Uncategorized")!.nodes!);
const rewardNodes = () => throughFile(rewardNodesOf([cake], sourceCategories, [hero], "Uncategorized")!.nodes!);
const achievementItems = () => throughFile(achievementItemsOf([hero])!.content as FileItem[]);

function emptyGroup(categories: Category[] = [], achievements: Achievement[] = []) {
  const rows = { categories, achievements, deeds: [] as Deed[], rewards: [] as Reward[] };
  const tables = {
    categories: memoryTable(rows.categories),
    deeds: memoryTable(rows.deeds),
    rewards: memoryTable(rows.rewards),
    achievements: memoryTable(rows.achievements),
  };
  const onMentorUpdate = vi.fn();
  return { rows, onMentorUpdate, importerFor: (member: Member) => new CatalogImporter({ tables, rows, member, onMentorUpdate }) };
}

const deedNamed = (group: ReturnType<typeof emptyGroup>, name: string) => group.rows.deeds.find((deed) => deed.name === name)!;

describe("the exported tree", () => {
  it("nests deeds in their categories, counts each category's own, and leaves empty ones out", () => {
    const [chores, uncategorized, ...rest] = deedNodes();
    expect(rest).toEqual([]);
    expect(chores).toMatchObject({ label: "Chores", count: 1, nodes: [{ label: "Kitchen", count: 1 }] });
    expect(uncategorized).toMatchObject({ label: "Uncategorized", count: 1 });
  });

  it("leaves out who owns and pays for a deed", () => {
    const [{ content }] = fileCategoriesOf(deedNodes())[0].items;
    for (const fieldName of ["ownerId", "stage", "origin", "payer", "sponsorId", "requestedPayer", "authorId", "categoryId"])
      expect(content).not.toHaveProperty(fieldName);
  });

  it("has nothing to offer when there are no deeds", () => {
    expect(deedNodesOf([], sourceCategories, "Uncategorized")).toBeUndefined();
  });
});

describe("the admin's import", () => {
  it("adds public items, recreating the categories with their looks and the achievement gate", () => {
    const group = emptyGroup([], [{ ...hero, id: "hero2" }]);
    group.importerFor(mentor).importDeeds(fileCategoriesOf(deedNodes()));
    group.importerFor(mentor).importRewards(fileCategoriesOf(rewardNodes()));
    const chores = group.rows.categories.find(({ name }) => name === "Chores")!;
    const kitchen = group.rows.categories.find(({ name }) => name === "Kitchen")!;
    expect(kitchen).toMatchObject({ parentId: chores.id, color: "#123456", icon: "star" });
    expect(deedNamed(group, "Dishes")).toMatchObject({ categoryId: kitchen.id, stage: "public", payer: "bank", examples: ["Plates", "Pans"], estimate: 20 });
    expect(deedNamed(group, "Dishes").ownerId).toBeUndefined();
    expect(deedNamed(group, "Loose").categoryId).toBeUndefined();
    expect(group.rows.rewards[0]).toMatchObject({ name: "Cake", gateAchievementId: "hero2", gateLevel: 2, stage: "public", examples: ["Cupcake"] });
  });

  it("creates only the categories of the chosen deeds", () => {
    const group = emptyGroup();
    const [chores] = deedNodes();
    group.importerFor(mentor).importDeeds(fileCategoriesOf([{ ...chores, content: { items: [] } }]));
    expect(group.rows.categories.map(({ name }) => name)).toEqual(["Chores", "Kitchen"]);
    expect(group.rows.deeds.map(({ name }) => name)).toEqual(["Dishes"]);
  });

  it("imported twice adds nothing the second time", () => {
    const group = emptyGroup();
    for (let round = 0; round < 2; round++) {
      group.importerFor(mentor).importDeeds(fileCategoriesOf(deedNodes()));
      group.importerFor(mentor).importAchievements(achievementItems());
      group.importerFor(mentor).importRewards(fileCategoriesOf(rewardNodes()));
    }
    expect([group.rows.deeds, group.rows.rewards, group.rows.achievements].map((rows) => rows.length)).toEqual([3, 1, 1]);
    expect(group.onMentorUpdate).not.toHaveBeenCalled();
  });

  it("updates an item of the same name and category, and keeps one in another category", () => {
    const group = emptyGroup(sourceCategories.map((category) => ({ ...category })));
    group.rows.deeds.push(
      storeDeedRow({ id: "same", name: "Dishes", categoryId: "kitchen", coin: "bronze", authorId: "bob" }),
      storeDeedRow({ id: "other", name: "Dishes", categoryId: "chores", coin: "bronze" }),
    );
    group.importerFor(mentor).importDeeds(fileCategoriesOf(deedNodes()));
    expect(group.rows.deeds.filter(({ name }) => name === "Dishes")).toEqual([
      expect.objectContaining({ id: "same", coin: "silver", authorId: "bob", estimate: 20 }),
      expect.objectContaining({ id: "other", coin: "bronze" }),
    ]);
    expect(group.onMentorUpdate).toHaveBeenCalledWith("deeds", expect.objectContaining({ id: "same", coin: "silver" }));
  });

  it("updates an achievement of the same name in place, so its earned levels stay", () => {
    const group = emptyGroup([], [{ ...hero, id: "old", bonusRate: 5 }]);
    group.importerFor(mentor).importAchievements(achievementItems());
    expect(group.rows.achievements).toEqual([expect.objectContaining({ id: "old", bonusRate: 10 })]);
  });

  it("keeps a reward's gate when the file's achievement isn't in the group", () => {
    const group = emptyGroup(sourceCategories.map((category) => ({ ...category })), [{ ...hero, id: "wise", name: "Wise" }]);
    group.rows.rewards.push(rewardRow({ id: "same", name: "Cake", categoryId: "treats", cost: 1, gateAchievementId: "wise", gateLevel: 1 }));
    group.importerFor(mentor).importRewards(fileCategoriesOf(rewardNodes()));
    expect(group.rows.rewards).toEqual([expect.objectContaining({ id: "same", cost: 10, gateAchievementId: "wise", gateLevel: 1 })]);
  });
});

describe("a player's import", () => {
  const playersGroup = () => emptyGroup([categoryRow("c", "Chores", "earn"), categoryRow("s", "Sweets", "spend")]);

  it("adds drafts in the nearest existing category, never creating one", () => {
    const group = playersGroup();
    group.importerFor(bob).importDeeds(fileCategoriesOf(deedNodes()));
    group.importerFor(bob).importRewards(fileCategoriesOf(rewardNodes()));
    expect(group.rows.categories).toHaveLength(2);
    expect(deedNamed(group, "Dishes")).toMatchObject({ categoryId: "c", ownerId: "bob", stage: "private", payer: "nobody", requestedPayer: "nobody", coin: "none" });
    expect(group.rows.rewards[0]).toMatchObject({ categoryId: "s", ownerId: "bob", stage: "private" });
    expect(group.rows.rewards[0].gateAchievementId).toBeUndefined();
  });

  it("leaves the group's own items alone and doesn't copy them", () => {
    const group = playersGroup();
    group.rows.deeds.push(storeDeedRow({ id: "public", name: "Dishes", categoryId: "c", coin: "gold" }));
    group.importerFor(bob).importDeeds(fileCategoriesOf(deedNodes()));
    expect(group.rows.deeds.filter(({ name }) => name === "Dishes")).toEqual([expect.objectContaining({ id: "public", coin: "gold" })]);
  });

  it("asks for a new approval when it changes a deed the bank pays for", () => {
    const group = playersGroup();
    group.rows.deeds.push(deedRow({ id: "copy", name: "Dishes", categoryId: "c", ownerId: "bob", origin: "store", payer: "bank", coin: "gold", revision: 0 }));
    group.importerFor(bob).importDeeds(fileCategoriesOf(deedNodes()));
    expect(deedNamed(group, "Dishes")).toMatchObject({ id: "copy", coin: "silver", stage: "published", payer: "nobody", revision: 1 });
  });

  it("takes a changed published reward back to a draft", () => {
    const group = playersGroup();
    group.rows.rewards.push(rewardRow({ id: "own", name: "Cake", categoryId: "s", ownerId: "bob", stage: "published", cost: 1 }));
    group.importerFor(bob).importRewards(fileCategoriesOf(rewardNodes()));
    expect(group.rows.rewards).toEqual([expect.objectContaining({ id: "own", cost: 10, stage: "private" })]);
  });
});

describe("items that don't fit", () => {
  function importedWith(change: Record<string, unknown>) {
    const group = emptyGroup();
    const [dishes] = fileCategoriesOf(deedNodes()).filter(({ path }) => path.includes("Kitchen"));
    Object.assign(dishes.items[0].content, change);
    group.importerFor(mentor).importDeeds([dishes]);
    return group.rows.deeds;
  }

  it.each([{ coin: "diamond" }, { name: "" }, { repeat: "custom", schedule: "every Monday" }])("skips a deed with %o", (change) => {
    expect(importedWith(change)).toEqual([]);
  });

  it("carries a custom deed's schedule", () => {
    expect(importedWith({ repeat: "custom", schedule: "0 0 * * 1,3,5" })).toEqual([expect.objectContaining({ schedule: "0 0 * * 1,3,5" })]);
  });

  it("drops only an estimate that isn't a number, and fields a deed doesn't have", () => {
    const [deed] = importedWith({ estimate: "half an hour", goal: 3 });
    expect(deed.estimate).toBeUndefined();
    expect(deed).not.toHaveProperty("goal");
  });

  it("skips an achievement whose rule counts categories", () => {
    const group = emptyGroup();
    const [heroItem] = achievementItems();
    const old = { content: { ...heroItem.content, name: "Old", rule: { type: "distinct", of: "categories", levels: [5] } } };
    group.importerFor(mentor).importAchievements([heroItem, old]);
    expect(group.rows.achievements.map(({ name }) => name)).toEqual(["Hero"]);
  });
});
