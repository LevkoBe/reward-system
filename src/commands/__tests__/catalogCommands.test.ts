import { describe, expect, it } from "vitest";
import type { Member, Reward } from "../../data/data";
import { inboxOf, Publications } from "../../derived/derived";
import { addFromStore, addToCart, placeOrder, removeReward } from "../commands";
import { memoryGroup, memoryTable, nextTime, rewardRow, storeDeedRow } from "./memoryGroup";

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

describe("removing a store deed", () => {
  it("keeps the copies players already took or were assigned", () => {
    const storeDeed = storeDeedRow({ name: "Read" });
    const deeds = [storeDeed];
    const table = memoryTable(deeds);
    addFromStore(table, ann, storeDeed, 1, nextTime());

    table.remove(storeDeed.id);

    expect(deeds).toEqual([expect.objectContaining({ name: "Read", ownerId: ann })]);
  });
});
