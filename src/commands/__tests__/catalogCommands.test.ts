import { describe, expect, it } from "vitest";
import type { Achievement, Category, Deed, Member, Publication, Reward } from "../../data/data";
import { categoryTreeDeletionBy, duplicateGroupsOf, inboxOf, Publications, suggestedRemovalIdsOf } from "../../derived/derived";
import { addFromStore, addToCart, moveToCategory, placeOrder, removeAchievement, removeCategoryTree, removeDuplicates, removeReward } from "../commands";
import { deedRow, memoryGroup, memoryTable, nextTime, rewardRow, storeDeedRow } from "./memoryGroup";

const mentor = { id: "mentor", name: "Mentor", role: "admin" } as Member;
const ann = "ann";

function noAchievements() {
  return 0;
}

function orderedGroup(phone: Reward) {
  const group = memoryGroup([phone]);
  group.tables.ledger.insert({ memberId: ann, type: "earn", amount: 100, coin: "bronze", at: nextTime() });
  addToCart(group.tables, group.spendRecords(), ann, phone, 1, noAchievements, nextTime());
  placeOrder(group.tables, group.spendRecords(), ann);
  return group;
}

function mentorInboxKinds(group: ReturnType<typeof memoryGroup>, rewards: readonly Reward[]) {
  const sources = {
    itemsByTable: { deeds: [], rewards, achievements: [] },
    publications: new Publications([]),
    earnRecords: group.records(),
    spendRecords: group.spendRecords(),
  };
  return inboxOf(sources, mentor).map((entry) => entry.kind);
}

describe("moving to a category", () => {
  it("moves every row that isn't there yet and keeps its place in the plan", () => {
    const deeds = [
      deedRow({ id: "dig", categoryId: "chores", order: 3 }),
      deedRow({ id: "swim", categoryId: "sport", order: 1 }),
      deedRow({ id: "read", categoryId: "chores", order: 2 }),
    ];
    moveToCategory(memoryTable(deeds), [deeds[0], deeds[1]], "sport");
    expect(deeds.map(({ id, categoryId, order }) => [id, categoryId, order])).toEqual([["dig", "sport", 3], ["swim", "sport", 1], ["read", "chores", 2]]);
  });

  it("takes a row out of its category when given none", () => {
    const deeds = [deedRow({ id: "dig", categoryId: "chores" })];
    moveToCategory(memoryTable(deeds), deeds, undefined);
    expect(deeds[0].categoryId).toBeUndefined();
  });
});

describe("removing a reward", () => {
  it("archives an ordered reward, so it leaves the store while its order stays in the inbox", () => {
    const rewards = [rewardRow({ id: "phone" })];
    const group = orderedGroup(rewards[0]);

    removeReward(memoryTable(rewards), rewards[0], group.orders);

    expect(rewards).toEqual([expect.objectContaining({ id: "phone", archived: true })]);
    expect(mentorInboxKinds(group, rewards)).toEqual(["order"]);
  });

  it("deletes a reward nobody ordered", () => {
    const rewards = [rewardRow({ id: "phone" }), rewardRow({ id: "ball" })];
    const group = orderedGroup(rewards[0]);

    removeReward(memoryTable(rewards), rewards[1], group.orders);

    expect(rewards.map((reward) => reward.id)).toEqual(["phone"]);
  });
});

describe("removing an achievement", () => {
  it("opens the rewards it locked", () => {
    const hero = { id: "hero", name: "Hero" } as Achievement;
    const achievements = [hero];
    const rewards = [rewardRow({ id: "phone", gateAchievementId: "hero", gateLevel: 2 }), rewardRow({ id: "ball" })];

    removeAchievement({ achievements: memoryTable(achievements), rewards: memoryTable(rewards) }, hero, [rewards[0]]);

    expect(achievements).toEqual([]);
    expect(rewards[0]).toMatchObject({ gateAchievementId: undefined, gateLevel: undefined });
  });
});

describe("removing a store deed", () => {
  it("keeps the copies players already took or were assigned", () => {
    const storeDeed = storeDeedRow({ name: "Read" });
    const deeds = [storeDeed];
    const table = memoryTable(deeds);
    addFromStore({ deeds: table, categories: memoryTable<Category>([]) }, [], ann, storeDeed, 1, nextTime());

    table.remove(storeDeed.id);

    expect(deeds).toContainEqual(expect.objectContaining({ name: "Read", ownerId: ann }));
    expect(deeds).not.toContainEqual(expect.objectContaining({ id: storeDeed.id }));
  });
});

describe("duplicates in Common", () => {
  const removeSuggested = (deeds: Deed[], publications: Publication[] = [], claims: Parameters<typeof removeDuplicates>[1]["claims"] = []) =>
    removeDuplicates(memoryTable(deeds), { deeds: [...deeds], claims }, new Set(suggestedRemovalIdsOf(duplicateGroupsOf(deeds, publications))));

  it("groups deeds by name whatever the case and spacing, and keeps the first of each", () => {
    const deeds = [storeDeedRow({ id: "first", name: "Wash dishes" }), storeDeedRow({ id: "second", name: " wash  Dishes " }), storeDeedRow({ id: "single", name: "Read" })];
    expect(duplicateGroupsOf(deeds, []).map(({ commonDeeds }) => commonDeeds.map(({ deed }) => deed.id))).toEqual([["first", "second"]]);
    removeSuggested(deeds);
    expect(deeds.map((deed) => deed.id)).toEqual(["first", "single"]);
  });

  it("never lists or removes a deed in a player's list, even when asked to", () => {
    const playersDeeds = [deedRow({ id: "a", name: "Read", ownerId: ann }), deedRow({ id: "b", name: "Read", ownerId: ann }), deedRow({ id: "c", name: "Read", ownerId: "bob" })];
    const deeds = [...playersDeeds, storeDeedRow({ id: "common", name: "Read" })];
    expect(duplicateGroupsOf(deeds, [])).toEqual([]);
    removeDuplicates(memoryTable(deeds), { deeds: [...deeds], claims: [] }, new Set(["a", "b", "c", "common"]));
    expect(deeds).toEqual(playersDeeds);
  });

  it("finds the old copy of an approved deed even after the player renames theirs, but only while they still have it", () => {
    const approval = { id: "p", itemTable: "deeds", itemId: "mine", revision: 1, verdict: "approved", publicId: "copy", at: nextTime() } as Publication;
    const mine = deedRow({ id: "mine", name: "Wash both cars", ownerId: ann });
    const deeds = [mine, storeDeedRow({ id: "copy", name: "Wash the car" })];
    expect(duplicateGroupsOf([deeds[1]], [approval])).toEqual([]);
    expect(duplicateGroupsOf([{ ...mine, archived: true }, deeds[1]], [approval])).toEqual([]);
    removeSuggested(deeds, [approval]);
    expect(deeds).toEqual([mine]);
  });

  it("archives a claimed duplicate instead of deleting it", () => {
    const deeds = [storeDeedRow({ id: "first", name: "Read" }), storeDeedRow({ id: "claimed", name: "Read" })];
    removeSuggested(deeds, [], [{ id: "c", deedId: "claimed", memberId: ann, sign: 1, cause: "step", at: nextTime(), note: undefined, shareBefore: undefined, shareAfter: undefined }]);
    expect(deeds.map((deed) => [deed.id, deed.archived])).toEqual([["first", false], ["claimed", true]]);
  });
});

describe("removing a category with everything under it", () => {
  function categoryRow(id: string, parentId?: string): Category {
    return { id, name: id, parentId, side: "spend", icon: "star", order: 0 } as Category;
  }

  it("removes its subcategories and their items, archives an ordered reward, and keeps what lies beside it", () => {
    const categories = [categoryRow("toys"), categoryRow("lego", "toys"), categoryRow("books")];
    const deeds = [storeDeedRow({ id: "build", categoryId: "lego" })];
    const rewards = [
      rewardRow({ id: "phone", categoryId: "toys" }),
      rewardRow({ id: "set", categoryId: "lego" }),
      rewardRow({ id: "novel", categoryId: "books" }),
    ];
    const group = orderedGroup(rewards[0]);
    const tables = { categories: memoryTable(categories), deeds: memoryTable(deeds), rewards: memoryTable(rewards) };

    removeCategoryTree(tables, categoryTreeDeletionBy(mentor, { categories, deeds, rewards }, "toys").removed, group);

    expect(categories.map((category) => category.id)).toEqual(["books"]);
    expect(deeds).toEqual([]);
    expect(rewards.map((reward) => [reward.id, reward.archived])).toEqual([["phone", true], ["novel", false]]);
  });
});
