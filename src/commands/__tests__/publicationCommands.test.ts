import { describe, expect, it } from "vitest";
import type { Achievement, Deed, Publication } from "../../data/data";
import { balance, Publications } from "../../derived/derived";
import {
  approvePublication,
  claim,
  declinePublication,
  publish,
  review,
  saveDraft,
  unpublish,
} from "../commands";
import { deedRow, memoryGroup, memoryTable, nextTime, rewardRow } from "./memoryGroup";

const ann = "ann";
const bob = "bob";

function catalogGroup(deeds: Deed[]) {
  const group = memoryGroup();
  const publicationRows: Publication[] = group.publications;
  const deedTable = memoryTable(deeds);
  const publicationTables = { items: deedTable, publications: memoryTable(publicationRows) };
  return {
    ...group,
    deeds,
    deedTable,
    publicationTables,
    view: (memberId: string) => new Publications(publicationRows).inViewOf(deeds, memberId),
    statusOf: (deed: Deed) => new Publications(publicationRows).statusOf(deed),
  };
}

function ownDeed(overrides: Partial<Deed> = {}): Deed {
  return deedRow({ coin: "bronze", stage: "private", ownerId: ann, ...overrides });
}

describe("what each player sees: public items, others' sponsored items, and their own", () => {
  it("shows public items and the player's own, never another player's draft", () => {
    const shared = deedRow();
    const mine = ownDeed();
    const bobs = ownDeed({ ownerId: bob });
    const group = catalogGroup([shared, mine, bobs]);
    expect(group.view(ann)).toEqual([shared, mine]);
    expect(group.view(bob)).toEqual([shared, bobs]);
  });

  it("shows a player's draft in place of the public item it edits, only to that player", () => {
    const shared = deedRow({ name: "Dishes" });
    const group = catalogGroup([shared]);
    saveDraft(group.deedTable, shared, { name: "Dishes and pans" }, ann);
    expect(group.view(ann).map((deed) => deed.name)).toEqual(["Dishes and pans"]);
    expect(group.view(bob).map((deed) => deed.name)).toEqual(["Dishes"]);
    expect(shared.name).toBe("Dishes");
  });
});

describe("publishing and the mentor's decision", () => {
  it("publishes a new deed as sponsored: live for everyone at once and offered to the bank", () => {
    const mine = ownDeed({ name: "Wash the car" });
    const group = catalogGroup([mine]);
    publish(group.deedTable, "deeds", mine);
    expect(group.statusOf(group.deeds[0])).toBe("sponsored");
    expect(group.view(bob).map((deed) => deed.name)).toEqual(["Wash the car"]);
    expect(new Publications(group.publications).isAwaitingDecision(group.deeds[0], "deeds")).toBe(true);
  });

  it("the bank adopting a sponsored deed makes it public at the mentor's price, for everyone", () => {
    const mine = ownDeed({ name: "Wash the car" });
    const group = catalogGroup([mine]);
    publish(group.deedTable, "deeds", mine);
    approvePublication(group.publicationTables, "deeds", group.deeds[0], { count: 1, coin: "gold" }, nextTime());
    expect(group.view(bob).map((deed) => [deed.name, deed.coin, deed.stage])).toEqual([["Wash the car", "gold", "public"]]);
    expect(group.view(ann)).toHaveLength(1);
  });

  it("publishes a new reward as sponsored and never offers it to the bank", () => {
    const group = catalogGroup([]);
    const rewards = [rewardRow({ stage: "private", ownerId: ann })];
    publish(memoryTable(rewards), "rewards", rewards[0]);
    expect(rewards[0].stage).toBe("sponsored");
    expect(new Publications(group.publications).isAwaitingDecision(rewards[0], "rewards")).toBe(false);
  });

  it("publishes an achievement for the mentor's approval, hidden from others until then", () => {
    const achievements = [{ id: "a", name: "Brave", stage: "private", ownerId: ann, revision: 0 } as Achievement];
    publish(memoryTable(achievements), "achievements", achievements[0]);
    const publications = new Publications([]);
    expect(publications.statusOf(achievements[0])).toBe("awaiting");
    expect(publications.isAwaitingDecision(achievements[0], "achievements")).toBe(true);
    expect(publications.inViewOf(achievements, bob)).toEqual([]);
  });

  it("approving a draft updates the public item in place and hides the draft", () => {
    const shared = deedRow({ name: "Dishes", coin: "silver" });
    const group = catalogGroup([shared]);
    saveDraft(group.deedTable, shared, { name: "Dishes and pans" }, ann);
    const draft = group.deeds[1];
    publish(group.deedTable, "deeds", draft);
    expect(group.statusOf(group.deeds[1])).toBe("awaiting");
    expect(group.view(bob).map((deed) => deed.name)).toEqual(["Dishes"]);
    approvePublication(group.publicationTables, "deeds", group.deeds[1], { count: 1, coin: "gold" }, nextTime());
    expect(group.view(bob)).toEqual([{ ...shared, name: "Dishes and pans", coin: "gold" }]);
    expect(group.view(ann).map((deed) => deed.id)).toEqual([shared.id]);
  });

  it("keeps a draft's examples when the mentor approves it into the public item", () => {
    const shared = deedRow({ name: "Small chore", examples: ["Sweep"] });
    const group = catalogGroup([shared]);
    saveDraft(group.deedTable, shared, { examples: ["Sweep", "Clear the table"] }, ann);
    expect(group.deeds[1].examples).toEqual(["Sweep", "Clear the table"]);
    publish(group.deedTable, "deeds", group.deeds[1]);
    approvePublication(group.publicationTables, "deeds", group.deeds[1], { count: 1, coin: "silver" }, nextTime());
    expect(group.deeds[0].examples).toEqual(["Sweep", "Clear the table"]);
  });

  it("a sponsored deed the bank declines stays live and paid by its author, until it's edited and published again", () => {
    const mine = ownDeed();
    const group = catalogGroup([mine]);
    publish(group.deedTable, "deeds", mine);
    declinePublication(group.publicationTables, "deeds", group.deeds[0], nextTime());
    const publications = new Publications(group.publications);
    expect(group.statusOf(group.deeds[0])).toBe("sponsored");
    expect(publications.isAwaitingDecision(group.deeds[0], "deeds")).toBe(false);
    expect(group.view(bob)).toHaveLength(1);
    saveDraft(group.deedTable, group.deeds[0], { name: "Better" }, ann);
    expect(group.statusOf(group.deeds[0])).toBe("draft");
    publish(group.deedTable, "deeds", group.deeds[0]);
    expect(new Publications(group.publications).isAwaitingDecision(group.deeds[0], "deeds")).toBe(true);
  });

  it("a declined edit stays the player's, marked declined", () => {
    const shared = deedRow();
    const group = catalogGroup([shared]);
    saveDraft(group.deedTable, shared, { name: "Better" }, ann);
    publish(group.deedTable, "deeds", group.deeds[1]);
    declinePublication(group.publicationTables, "deeds", group.deeds[1], nextTime());
    expect(group.statusOf(group.deeds[1])).toBe("declined");
  });

  it("withdrawing a sponsored deed brings it back to a draft, hidden from others", () => {
    const mine = ownDeed();
    const group = catalogGroup([mine]);
    publish(group.deedTable, "deeds", mine);
    unpublish(group.deedTable, group.deeds[0]);
    expect(group.statusOf(group.deeds[0])).toBe("draft");
    expect(group.view(bob)).toEqual([]);
  });
});

describe("claims made before an item is public", () => {
  it("are paid at the public price once the mentor approves the item", () => {
    const mine = ownDeed({ name: "Wash the car" });
    const group = catalogGroup([mine]);
    claim(group.tables, group.records(), ann, mine, 1, nextTime());
    publish(group.deedTable, "deeds", mine);
    approvePublication(group.publicationTables, "deeds", group.deeds[0], { count: 1, coin: "gold" }, nextTime());
    const publicDeed = group.deeds[1];
    const [pendingClaim] = group.records().openClaims(ann);
    expect(pendingClaim.deedId).toBe(publicDeed.id);
    review(group.tables, pendingClaim, publicDeed, "approved", { at: nextTime() });
    expect(balance(ann, group.ledger).prices()).toEqual([{ count: 1, coin: "gold" }]);
  });
});
