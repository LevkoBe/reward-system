import { describe, expect, it } from "vitest";
import type { Deed, Publication } from "../../data/data";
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
import { deedRow, memoryGroup, memoryTable, nextTime } from "./memoryGroup";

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

describe("what each player sees: public items plus their own", () => {
  it("shows public items and the player's own, never another player's", () => {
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
  it("publishes a new item, and approval makes it public with the mentor's price, for everyone", () => {
    const mine = ownDeed({ name: "Wash the car" });
    const group = catalogGroup([mine]);
    publish(group.deedTable, mine);
    expect(group.statusOf(group.deeds[0])).toBe("awaiting");
    approvePublication(group.publicationTables, "deeds", group.deeds[0], { count: 1, coin: "gold" }, nextTime());
    expect(group.view(bob).map((deed) => [deed.name, deed.coin, deed.stage])).toEqual([["Wash the car", "gold", "public"]]);
    expect(group.view(ann)).toHaveLength(1);
  });

  it("approving a draft updates the public item in place and hides the draft", () => {
    const shared = deedRow({ name: "Dishes", coin: "silver" });
    const group = catalogGroup([shared]);
    saveDraft(group.deedTable, shared, { name: "Dishes and pans" }, ann);
    const draft = group.deeds[1];
    publish(group.deedTable, draft);
    approvePublication(group.publicationTables, "deeds", group.deeds[1], { count: 1, coin: "gold" }, nextTime());
    expect(group.view(bob)).toEqual([{ ...shared, name: "Dishes and pans", coin: "gold" }]);
    expect(group.view(ann).map((deed) => deed.id)).toEqual([shared.id]);
  });

  it("a declined item stays the player's, marked declined, until it's edited and published again", () => {
    const mine = ownDeed();
    const group = catalogGroup([mine]);
    publish(group.deedTable, mine);
    declinePublication(group.publicationTables, "deeds", group.deeds[0], nextTime());
    expect(group.statusOf(group.deeds[0])).toBe("declined");
    saveDraft(group.deedTable, group.deeds[0], { name: "Better" }, ann);
    expect(group.statusOf(group.deeds[0])).toBe("draft");
    publish(group.deedTable, group.deeds[0]);
    expect(group.statusOf(group.deeds[0])).toBe("awaiting");
  });

  it("withdrawing a publication brings the item back to a draft", () => {
    const mine = ownDeed();
    const group = catalogGroup([mine]);
    publish(group.deedTable, mine);
    unpublish(group.deedTable, group.deeds[0]);
    expect(group.statusOf(group.deeds[0])).toBe("draft");
  });
});

describe("claims made before an item is public", () => {
  it("are paid at the public price once the mentor approves the item", () => {
    const mine = ownDeed({ name: "Wash the car" });
    const group = catalogGroup([mine]);
    claim(group.tables, group.records(), ann, mine, 1, nextTime());
    publish(group.deedTable, mine);
    approvePublication(group.publicationTables, "deeds", group.deeds[0], { count: 1, coin: "gold" }, nextTime());
    const publicDeed = group.deeds[1];
    const [pendingClaim] = group.records().openClaims(ann);
    expect(pendingClaim.deedId).toBe(publicDeed.id);
    review(group.tables, pendingClaim, publicDeed, "approved", { at: nextTime() });
    expect(balance(ann, group.ledger).prices()).toEqual([{ count: 1, coin: "gold" }]);
  });
});
