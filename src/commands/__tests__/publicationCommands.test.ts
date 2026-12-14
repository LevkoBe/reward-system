import { describe, expect, it } from "vitest";
import type { Achievement, Deed, Publication, Reward } from "../../data/data";
import { balance, Publications, worksheetOf } from "../../derived/derived";
import {
  approvePublication,
  claim,
  declinePublication,
  draftOf,
  dropDeedFunding,
  publish,
  review,
  unpublish,
} from "../commands";
import { deedRow, memoryGroup, memoryTable, nextTime, rewardRow, storeDeedRow } from "./memoryGroup";

const ann = "ann";
const bob = "bob";

function catalogGroup(deeds: Deed[]) {
  const group = memoryGroup();
  const publicationRows: Publication[] = group.publications;
  const deedTable = memoryTable(deeds);
  const publicationTables = { items: deedTable, publications: memoryTable(publicationRows) };
  const publications = () => new Publications(publicationRows);
  const fundedDeeds = () => publications().withApprovedFunding(deeds);
  return {
    ...group,
    deeds,
    deedTable,
    publicationTables,
    worksheet: (memberId: string) => worksheetOf(fundedDeeds(), memberId),
    store: (memberId: string) => publications().storeDeedsOf(deeds, memberId),
    statusOf: (deed: Deed) => publications().deedStatusOf(publications().withApprovedFunding([deed])[0]),
  };
}

function writtenDeed(overrides: Partial<Deed> = {}): Deed {
  return deedRow({ coin: "bronze", ownerId: ann, origin: "written", payer: "nobody", ...overrides });
}

const gold = { count: 1, coin: "gold" } as const;

describe("each player's own deeds", () => {
  it("shows a player only the deeds they own, never the store or another player's", () => {
    const stored = storeDeedRow();
    const mine = writtenDeed();
    const bobs = writtenDeed({ ownerId: bob });
    const group = catalogGroup([stored, mine, bobs]);
    expect(group.worksheet(ann)).toEqual([mine]);
    expect(group.worksheet(bob)).toEqual([bobs]);
  });
});

describe("publishing a deed and the mentor's decision", () => {
  it("offers a priced deed in the others' store, paid by its author and offered to the bank", () => {
    const mine = writtenDeed({ name: "Wash the car", sponsoring: true });
    const group = catalogGroup([mine]);
    publish(group.deedTable, "deeds", mine);
    expect(group.statusOf(group.deeds[0])).toBe("sponsored");
    expect(group.store(bob).map((deed) => deed.name)).toEqual(["Wash the car"]);
    expect(group.store(ann)).toEqual([]);
    expect(group.worksheet(bob)).toEqual([]);
    expect(new Publications(group.publications).isAwaitingDecision(group.deeds[0], "deeds")).toBe(true);
  });

  it("asks the bank for a priced deed its author doesn't pay for, and keeps it out of the store", () => {
    const mine = writtenDeed({ name: "Wash the car", sponsoring: false });
    const group = catalogGroup([mine]);
    publish(group.deedTable, "deeds", mine);
    expect(group.statusOf(group.deeds[0])).toBe("awaiting");
    expect(group.store(bob)).toEqual([]);
  });

  it("asks the bank for an unpriced deed even when its author offers to pay", () => {
    const mine = writtenDeed({ coin: "none", sponsoring: true });
    const group = catalogGroup([mine]);
    publish(group.deedTable, "deeds", mine);
    expect(group.statusOf(group.deeds[0])).toBe("awaiting");
  });

  it("keeps a deed published without a price out of the store until the mentor prices it", () => {
    const mine = writtenDeed({ name: "Wash the car", coin: "none" });
    const group = catalogGroup([mine]);
    publish(group.deedTable, "deeds", mine);
    expect(group.statusOf(group.deeds[0])).toBe("awaiting");
    expect(group.store(bob)).toEqual([]);
    approvePublication(group.publicationTables, "deeds", group.deeds[0], gold, nextTime());
    expect(group.store(bob).map((deed) => [deed.name, deed.coin, deed.payer, deed.authorId])).toEqual([["Wash the car", "gold", "bank", ann]]);
    expect(group.worksheet(ann).map((deed) => [deed.coin, deed.payer])).toEqual([["gold", "bank"]]);
    expect(group.statusOf(group.deeds[0])).toBe("public");
  });

  it("replaces the author's entry in the store with the bank's once the bank adopts a sponsored deed", () => {
    const mine = writtenDeed({ name: "Wash the car", sponsoring: true });
    const group = catalogGroup([mine]);
    publish(group.deedTable, "deeds", mine);
    approvePublication(group.publicationTables, "deeds", group.deeds[0], gold, nextTime());
    expect(group.store(bob).map((deed) => [deed.name, deed.stage, deed.coin])).toEqual([["Wash the car", "public", "gold"]]);
    expect(group.worksheet(ann).map((deed) => deed.payer)).toEqual(["bank"]);
  });

  it("funds only the player's own copy when the mentor approves an edited copy from the store", () => {
    const stored = storeDeedRow({ name: "Dishes", coin: "silver" });
    const copy = deedRow({ name: "Dishes and pans", coin: "silver", ownerId: ann, origin: "store", payer: "nobody" });
    const group = catalogGroup([stored, copy]);
    publish(group.deedTable, "deeds", copy);
    expect(group.statusOf(group.deeds[1])).toBe("awaiting");
    expect(group.store(bob).map((deed) => deed.name)).toEqual(["Dishes"]);
    approvePublication(group.publicationTables, "deeds", group.deeds[1], gold, nextTime());
    expect(group.deeds).toHaveLength(2);
    expect(group.store(bob).map((deed) => [deed.name, deed.coin])).toEqual([["Dishes", "silver"]]);
    expect(group.worksheet(ann).map((deed) => [deed.name, deed.coin, deed.payer])).toEqual([["Dishes and pans", "gold", "bank"]]);
  });

  it("drops the bank's funding when the agreed terms change, until the mentor approves again", () => {
    const mine = writtenDeed({ coin: "none" });
    const group = catalogGroup([mine]);
    publish(group.deedTable, "deeds", mine);
    approvePublication(group.publicationTables, "deeds", group.deeds[0], gold, nextTime());
    dropDeedFunding(group.deedTable, group.deeds[0]);
    expect(group.statusOf(group.deeds[0])).toBe("draft");
    expect(group.worksheet(ann)[0].payer).toBe("nobody");
    publish(group.deedTable, "deeds", { ...group.deeds[0], coin: "none" });
    approvePublication(group.publicationTables, "deeds", group.deeds[0], gold, nextTime());
    expect(group.worksheet(ann)[0].payer).toBe("bank");
  });

  it("keeps a sponsored deed the bank declines in the store, paid by its author", () => {
    const mine = writtenDeed({ sponsoring: true });
    const group = catalogGroup([mine]);
    publish(group.deedTable, "deeds", mine);
    declinePublication(group.publicationTables, "deeds", group.deeds[0], nextTime());
    expect(group.statusOf(group.deeds[0])).toBe("sponsored");
    expect(new Publications(group.publications).isAwaitingDecision(group.deeds[0], "deeds")).toBe(false);
    expect(group.store(bob)).toHaveLength(1);
  });

  it("marks a declined copy declined and leaves it unpaid", () => {
    const copy = deedRow({ ownerId: ann, origin: "store", payer: "nobody" });
    const group = catalogGroup([copy]);
    publish(group.deedTable, "deeds", copy);
    declinePublication(group.publicationTables, "deeds", group.deeds[0], nextTime());
    expect(group.statusOf(group.deeds[0])).toBe("declined");
    expect(group.worksheet(ann)[0].payer).toBe("nobody");
  });

  it("removes a withdrawn sponsored deed from the store and keeps it on its author's list, and offers it again", () => {
    const mine = writtenDeed({ sponsoring: true });
    const group = catalogGroup([mine]);
    publish(group.deedTable, "deeds", mine);
    unpublish(group.deedTable, group.deeds[0]);
    expect(group.statusOf(group.deeds[0])).toBe("draft");
    expect(group.store(bob)).toEqual([]);
    expect(group.worksheet(ann)).toHaveLength(1);
    publish(group.deedTable, "deeds", group.deeds[0]);
    expect(group.store(bob)).toHaveLength(1);
  });
});

describe("rewards and achievements", () => {
  it("publishes a new reward as sponsored and never offers it to the bank", () => {
    const rewards = [rewardRow({ stage: "private", ownerId: ann })];
    publish(memoryTable(rewards), "rewards", rewards[0]);
    expect(rewards[0].stage).toBe("sponsored");
    expect(new Publications([]).isAwaitingDecision(rewards[0], "rewards")).toBe(false);
  });

  it("publishes an achievement for the mentor's approval, hidden from others until then", () => {
    const achievements = [{ id: "a", name: "Brave", stage: "private", ownerId: ann, revision: 0 } as Achievement];
    publish(memoryTable(achievements), "achievements", achievements[0]);
    const publications = new Publications([]);
    expect(publications.statusOf(achievements[0])).toBe("awaiting");
    expect(publications.isAwaitingDecision(achievements[0], "achievements")).toBe(true);
    expect(publications.inViewOf(achievements, bob)).toEqual([]);
  });

  it("approving a reward draft updates the public reward in place and hides the draft", () => {
    const shared = rewardRow({ name: "Cinema", examples: ["Cartoon"] });
    const rewards: Reward[] = [shared];
    const publicationRows: Publication[] = [];
    const rewardTable = memoryTable(rewards);
    rewardTable.insert({ ...draftOf(shared, ann), name: "Cinema night", examples: ["Cartoon", "Popcorn"] } as Reward);
    publish(rewardTable, "rewards", rewards[1]);
    expect(new Publications(publicationRows).inViewOf(rewards, bob).map((reward) => reward.name)).toEqual(["Cinema"]);
    approvePublication({ items: rewardTable, publications: memoryTable(publicationRows) }, "rewards", rewards[1], { count: 3, coin: "gold" }, nextTime());
    expect(rewards[0]).toMatchObject({ name: "Cinema night", examples: ["Cartoon", "Popcorn"], cost: 3, coin: "gold" });
    expect(new Publications(publicationRows).inViewOf(rewards, ann).map((reward) => reward.id)).toEqual([shared.id]);
  });
});

describe("claims made before a deed is funded", () => {
  it("are paid at the mentor's price once the bank funds the deed", () => {
    const mine = writtenDeed({ name: "Wash the car", coin: "none" });
    const group = catalogGroup([mine]);
    claim(group.tables, group.records(), ann, mine, 1, nextTime());
    publish(group.deedTable, "deeds", mine);
    approvePublication(group.publicationTables, "deeds", group.deeds[0], gold, nextTime());
    const [fundedDeed] = group.worksheet(ann);
    const [pendingClaim] = group.records().openClaims(ann);
    expect(pendingClaim.deedId).toBe(fundedDeed.id);
    review(group.tables, pendingClaim, fundedDeed, "approved", { at: nextTime() });
    expect(balance(ann, group.ledger).prices()).toEqual([gold]);
  });
});
