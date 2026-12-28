import { describe, expect, it } from "vitest";
import type { Achievement, Deed, Publication, Reward } from "../../data/data";
import { balance, Publications, storeDeedsOf, worksheetOf } from "../../derived/derived";
import {
  approveCoinSetByMentor,
  approvePublication,
  changeDeedTerms,
  claim,
  createDeedIn,
  declinePublication,
  draftOf,
  publish,
  settleDeedPayment,
  toggleDeedStar,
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
    store: () => storeDeedsOf(fundedDeeds()),
    othersOffers: (memberId: string) => publications().sponsoredByOthersOf(deeds, memberId),
    paymentOf: (deed: Deed) => publications().deedPaymentOf(publications().withApprovedFunding([deed])[0]).kind,
    insert: (deed: Deed) => deedTable.insert(deed) as Deed,
    create: (changes: Partial<Deed>) => {
      const created = createDeedIn(deedTable, ann, "Deed", "one-time", 0, { at: nextTime() });
      deedTable.update(created.id, changes);
      const saved = deeds.find((deed) => deed.id === created.id)!;
      settleDeedPayment(deedTable, saved, undefined);
      return deeds.find((deed) => deed.id === created.id)!;
    },
    save: (deedBefore: Deed, changes: Partial<Deed>) => {
      deedTable.update(deedBefore.id, changes);
      settleDeedPayment(deedTable, deeds.find((deed) => deed.id === deedBefore.id)!, deedBefore);
      return deeds.find((deed) => deed.id === deedBefore.id)!;
    },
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

describe("who pays for a player's own deed", () => {
  it("starts a new deed as a private draft that nobody pays for", () => {
    const group = catalogGroup([]);
    const draft = createDeedIn(group.deedTable, ann, "Wash the car", "one-time", 0, { at: nextTime() });
    expect([draft.stage, draft.requestedPayer, draft.coin, group.paymentOf(draft)]).toEqual(["private", "nobody", "none", "unpaid"]);
    expect(new Publications(group.publications).isAwaitingDecision(draft, "deeds")).toBe(false);
    expect(group.othersOffers(bob)).toEqual([]);
  });

  it("publishes a draft with the chosen coin and payer, and turns it back into a draft when nobody pays", () => {
    const group = catalogGroup([]);
    const draft = createDeedIn(group.deedTable, ann, "Wash the car", "one-time", 0, { at: nextTime() });
    changeDeedTerms(group.deedTable, draft, { coin: "gold", requestedPayer: "bank" });
    const published = group.deeds[0];
    expect([published.coin, published.stage, published.revision]).toEqual(["gold", "published", draft.revision + 1]);
    expect(group.paymentOf(published)).toBe("awaiting");
    changeDeedTerms(group.deedTable, published, { requestedPayer: "nobody" });
    expect([group.deeds[0].stage, group.deeds[0].coin, group.paymentOf(group.deeds[0])]).toEqual(["private", "none", "unpaid"]);
  });

  it("asks the bank for a published deed, and an approval pays that same deed without adding another", () => {
    const group = catalogGroup([]);
    const mine = group.create({ name: "Wash the car", coin: "none", requestedPayer: "bank" });
    expect(group.paymentOf(mine)).toBe("awaiting");
    expect(new Publications(group.publications).isAwaitingDecision(mine, "deeds")).toBe(true);
    approvePublication(group.publicationTables, "deeds", mine, gold, nextTime());
    expect(group.paymentOf(group.deeds[0])).toBe("bank");
    expect(group.deeds.map((deed) => [deed.id, deed.coin])).toEqual([[mine.id, "gold"]]);
    expect(group.worksheet(ann).map((deed) => [deed.coin, deed.payer])).toEqual([["gold", "bank"]]);
  });

  it("offers a deed its author pays for in the others' store without asking the mentor", () => {
    const group = catalogGroup([]);
    const mine = group.create({ name: "Wash the car", requestedPayer: "owner" });
    expect(group.paymentOf(mine)).toBe("offered");
    expect(group.othersOffers(bob).map((deed) => deed.name)).toEqual(["Wash the car"]);
    expect(group.othersOffers(ann)).toEqual([]);
    expect(new Publications(group.publications).isAwaitingDecision(mine, "deeds")).toBe(false);
  });

  it("keeps a deed nobody pays for out of the mentor's inbox", () => {
    const group = catalogGroup([]);
    const mine = group.create({ requestedPayer: "nobody" });
    expect(group.paymentOf(mine)).toBe("unpaid");
    expect(new Publications(group.publications).isAwaitingDecision(mine, "deeds")).toBe(false);
    expect(group.othersOffers(bob)).toEqual([]);
  });

  it("switches between every pair of payers in both directions", () => {
    const stageByPayer = { bank: "published", owner: "sponsored", nobody: "private" } as const;
    const payers = ["bank", "owner", "nobody"] as const;
    for (const from of payers)
      for (const to of payers.filter((payer) => payer !== from)) {
        const group = catalogGroup([]);
        const mine = group.create({ requestedPayer: from });
        const switched = group.save(mine, { requestedPayer: to });
        expect([from, to, switched.stage]).toEqual([from, to, stageByPayer[to]]);
        expect(switched.revision).toBe(mine.revision + 1);
      }
  });

  it("asks the mentor again when the terms of a paid deed change, and keeps paying for other changes", () => {
    const group = catalogGroup([]);
    const mine = group.create({ coin: "silver", requestedPayer: "bank" });
    approvePublication(group.publicationTables, "deeds", mine, gold, nextTime());
    const moved = group.save(group.deeds[0], { dueOn: "2026-12-31" });
    expect(group.paymentOf(moved)).toBe("bank");
    const renamed = group.save(moved, { name: "Wash the car twice" });
    expect(group.paymentOf(renamed)).toBe("awaiting");
    expect(new Publications(group.publications).isAwaitingDecision(renamed, "deeds")).toBe(true);
    approvePublication(group.publicationTables, "deeds", renamed, gold, nextTime());
    expect(group.paymentOf(group.deeds[0])).toBe("bank");
    expect(group.store().map((deed) => deed.name)).toEqual(["Wash the car twice"]);
  });

  it("asks again after a decline once the declined deed changes", () => {
    const group = catalogGroup([]);
    const mine = group.create({ requestedPayer: "bank" });
    declinePublication(group.publicationTables, "deeds", mine, nextTime());
    expect(group.paymentOf(group.deeds[0])).toBe("declined");
    const changed = group.save(group.deeds[0], { coin: "gold" });
    expect(group.paymentOf(changed)).toBe("awaiting");
  });

  it("asks the bank about a changed copy from the store and funds only that copy once approved", () => {
    const stored = storeDeedRow({ name: "Dishes", coin: "silver" });
    const group = catalogGroup([stored]);
    const copy = group.insert(deedRow({ name: "Dishes", coin: "silver", ownerId: ann, origin: "store", payer: "sponsor", sponsorId: bob }));
    expect(group.paymentOf(copy)).toBe("sponsor");
    const moved = group.save(copy, { dueOn: "2026-12-31" });
    expect(group.paymentOf(moved)).toBe("sponsor");
    const changed = group.save(moved, { name: "Dishes and pans" });
    expect(group.paymentOf(changed)).toBe("awaiting");
    approvePublication(group.publicationTables, "deeds", changed, gold, nextTime());
    expect(group.deeds).toHaveLength(2);
    expect(group.deeds[0]).toEqual(stored);
    expect(group.worksheet(ann).map((deed) => [deed.name, deed.coin, deed.payer])).toEqual([["Dishes and pans", "gold", "bank"]]);
  });

  it("drops an archived deed from the mentor's inbox and from the others' store", () => {
    const group = catalogGroup([]);
    const asked = group.create({ requestedPayer: "bank" });
    const offered = group.create({ requestedPayer: "owner" });
    for (const deed of [asked, offered]) group.deedTable.update(deed.id, { archived: true });
    const publications = new Publications(group.publications);
    expect(publications.isAwaitingDecision(group.deeds[0], "deeds")).toBe(false);
    expect(group.othersOffers(bob)).toEqual([]);
    expect(group.store()).toEqual([]);
  });

  it("stops offering a deed its author paid for when they stop paying", () => {
    const group = catalogGroup([]);
    const mine = group.create({ requestedPayer: "owner" });
    changeDeedTerms(group.deedTable, mine, { requestedPayer: "nobody" });
    expect(group.paymentOf(group.deeds[0])).toBe("unpaid");
    expect(group.othersOffers(bob)).toEqual([]);
    expect(group.worksheet(ann)).toHaveLength(1);
  });
});

describe("the mentor editing a player's deed in the store", () => {
  function editedByMentor(before: Partial<Deed>, changes: Partial<Deed>) {
    const group = catalogGroup([writtenDeed(before)]);
    group.deedTable.update(group.deeds[0].id, changes);
    if (changes.coin !== undefined) approveCoinSetByMentor(group.publicationTables, group.deeds[0], nextTime());
    return { group, edited: group.worksheet(ann)[0] };
  }

  it("keeps the category the player moved an approved deed to", () => {
    const group = catalogGroup([]);
    const mine = group.create({ coin: "silver", requestedPayer: "bank", categoryId: "chores" });
    approvePublication(group.publicationTables, "deeds", mine, gold, nextTime());
    group.save(group.deeds[0], { categoryId: "garage", steps: ["Soap"] });
    group.deedTable.update(mine.id, { name: "Wash both cars", coin: "unique" });
    approveCoinSetByMentor(group.publicationTables, group.deeds[0], nextTime());
    expect(group.store()).toEqual([expect.objectContaining({ id: mine.id, name: "Wash both cars", categoryId: "garage", steps: ["Soap"], coin: "unique", payer: "bank" })]);
  });

  it("makes the bank pay the coin set on a draft, which then has published terms like any paid deed", () => {
    const { group, edited } = editedByMentor({ stage: "private", requestedPayer: "nobody", coin: "none" }, { coin: "gold" });
    expect(edited).toMatchObject({ payer: "bank", coin: "gold", stage: "published", requestedPayer: "bank" });
    expect(group.paymentOf(group.deeds[0])).toBe("bank");
    expect(new Publications(group.publications).isAwaitingDecision(group.deeds[0], "deeds")).toBe(false);
    const moved = group.save(group.deeds[0], { dueOn: "2026-12-31" });
    expect(group.paymentOf(moved)).toBe("bank");
  });

  it("answers a waiting request with the coin the mentor sets", () => {
    const { group } = editedByMentor({ stage: "published", coin: "silver" }, { coin: "gold" });
    expect(group.paymentOf(group.deeds[0])).toBe("bank");
  });

  it("reprices a deed the player pays for without taking over the payment", () => {
    const { group } = editedByMentor({ stage: "sponsored", requestedPayer: "owner", coin: "silver" }, { coin: "gold" });
    expect(group.paymentOf(group.deeds[0])).toBe("offered");
    expect(group.publications).toEqual([]);
  });
});

describe("the mentor starring a player's deed", () => {
  it("stars it and unstars it again, and an approval keeps the star", () => {
    const group = catalogGroup([]);
    const mine = group.create({ coin: "silver", requestedPayer: "bank" });
    toggleDeedStar(group.deedTable, group.deeds[0]);
    approvePublication(group.publicationTables, "deeds", mine, gold, nextTime());
    expect(group.worksheet(ann)[0].starred).toBe(true);
    toggleDeedStar(group.deedTable, group.deeds[0]);
    expect(group.worksheet(ann)[0].starred).toBe(false);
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
    approvePublication({ items: rewardTable, publications: memoryTable(publicationRows) }, "rewards", rewards[1], { price: { count: 3, coin: "gold" } }, nextTime());
    expect(rewards[0]).toMatchObject({ name: "Cinema night", examples: ["Cartoon", "Popcorn"], cost: 3, coin: "gold" });
    expect(new Publications(publicationRows).inViewOf(rewards, ann).map((reward) => reward.id)).toEqual([shared.id]);
  });

  it("approving a reward sets the price cap the admin agreed, over the one the player proposed", () => {
    const rewards: Reward[] = [];
    const rewardTable = memoryTable(rewards);
    rewardTable.insert(rewardRow({ name: "Toy", stage: "private", ownerId: "ann", priceCap: 2000 }));
    publish(rewardTable, "rewards", rewards[0]);
    approvePublication({ items: rewardTable, publications: memoryTable<Publication>([]) }, "rewards", rewards[0], { price: { count: 10, coin: "unique" }, priceCap: 1000 }, nextTime());
    expect(rewards.find((reward) => reward.stage === "public")).toMatchObject({ name: "Toy", priceCap: 1000 });
  });
});

describe("claims made before a deed is funded", () => {
  it("are paid at the mentor's price once the bank funds the deed", () => {
    const mine = writtenDeed({ name: "Wash the car", coin: "none" });
    const group = catalogGroup([mine]);
    claim(group.tables, group.records(), ann, mine, 1, nextTime());
    settleDeedPayment(group.deedTable, mine, undefined);
    approvePublication(group.publicationTables, "deeds", group.deeds[0], gold, nextTime());
    const [fundedDeed] = group.worksheet(ann);
    const [pendingClaim] = group.records().openClaims(ann);
    expect(pendingClaim.deedId).toBe(fundedDeed.id);
    group.reviewBatch(pendingClaim.memberId, [fundedDeed], "approved", { at: nextTime() });
    expect(balance(ann, group.ledger).prices()).toEqual([gold]);
  });
});
