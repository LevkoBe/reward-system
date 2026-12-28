import { describe, expect, it } from "vitest";
import type { Category, Deed, Publication } from "../../data/data";
import { hasAgreedTermsChanged, placementFor, Publications, storeDeedsOf, storeSectionsOf, worksheetOf } from "../../derived/derived";
import { addFromStore, declinePublication } from "../commands";
import { deedRow, memoryTable, nextTime, storeDeedRow } from "./memoryGroup";

function storeWith(storeDeed: Deed) {
  const deeds = [storeDeed];
  const categories: Category[] = [];
  const table = memoryTable(deeds);
  const tables = { deeds: table, categories: memoryTable(categories) };
  const take = (memberId: string, deed: Deed, order = 0) => addFromStore(tables, categories, memberId, deed, order, nextTime());
  const fundedDeeds = () => new Publications([]).withApprovedFunding(deeds);
  return { deeds, categories, table, take, fundedDeeds };
}

describe("adding a bank deed from the store", () => {
  it("makes it the member's own private deed with the store deed's content and no link back to it", () => {
    const stored = storeDeedRow({ name: "Read", examples: ["A chapter"], coin: "gold", repeat: "day", categoryId: "books" });
    const store = storeWith(stored);
    const copy = store.take("ann", stored, 4);
    expect(copy).toMatchObject({
      name: "Read",
      examples: ["A chapter"],
      coin: "gold",
      repeat: "day",
      categoryId: "books",
      ownerId: "ann",
      stage: "private",
      origin: "store",
      archived: false,
      order: 4,
    });
    expect(copy.id).not.toBe(stored.id);
  });

  it("writes only the member's own deed, so a player can add it in a shared group", () => {
    const stored = storeDeedRow({ name: "Read" });
    const store = storeWith(stored);
    store.take("ann", stored);
    expect(store.deeds.filter((deed) => deed.ownerId !== "ann")).toEqual([stored]);
  });

  it("is paid by the bank at the store price without waiting for a review", () => {
    const stored = storeDeedRow({ coin: "gold" });
    const store = storeWith(stored);
    const copy = store.take("ann", stored);
    expect(store.fundedDeeds().find((deed) => deed.id === copy.id)).toMatchObject({ payer: "bank", coin: "gold" });
  });

  it("shows the copy in its member's section and the original in Common", () => {
    const stored = storeDeedRow({ name: "Read" });
    const store = storeWith(stored);
    store.take("ann", stored);
    const { commonDeeds, deedsByOwnerId } = storeSectionsOf(storeDeedsOf(store.deeds), new Set(["ann"]));
    expect(commonDeeds).toEqual([stored]);
    expect(deedsByOwnerId.get("ann")?.map((deed) => deed.name)).toEqual(["Read"]);
  });

  it("keeps the schedule of a deed with a custom repeat, and leaves its personal due date behind", () => {
    const stored = storeDeedRow({ repeat: "custom", schedule: "0 0 * * 1,3", dueOn: "2026-12-31" });
    const copy = storeWith(stored).take("ann", stored);
    expect(copy).toMatchObject({ repeat: "custom", schedule: "0 0 * * 1,3" });
    expect(copy.dueOn).toBeUndefined();
  });

  it("keeps the time estimate", () => {
    const stored = storeDeedRow({ estimate: 120 });
    expect(storeWith(stored).take("ann", stored)).toMatchObject({ estimate: 120 });
  });

  it("keeps the copy as it was when the mentor later edits the store deed, and the store deed as it was when the copy is edited", () => {
    const stored = storeDeedRow({ name: "Read", coin: "gold" });
    const store = storeWith(stored);
    const copy = store.take("ann", stored);
    store.table.update(stored.id, { name: "Read a book", coin: "silver" });
    store.table.update(copy.id, { name: "Read a comic" });
    expect(store.deeds.find((deed) => deed.id === stored.id)).toMatchObject({ name: "Read a book", coin: "silver" });
    expect(store.deeds.find((deed) => deed.id === copy.id)).toMatchObject({ name: "Read a comic", coin: "gold" });
  });
});

describe("adding a player's sponsored deed from the store", () => {
  it("makes the sponsor pay for the copy and asks the bank for nothing", () => {
    const sponsored = deedRow({ ownerId: "bob", stage: "sponsored", origin: "written", payer: "nobody", requestedPayer: "owner" });
    const copy = storeWith(sponsored).take("ann", sponsored);
    expect(copy).toMatchObject({ ownerId: "ann", origin: "store", payer: "sponsor", sponsorId: "bob", requestedPayer: "bank" });
  });
});

describe("adding a deed nobody has agreed to pay for", () => {
  const written = { ownerId: "bob", origin: "written", payer: "nobody", coin: "gold" } as const;
  const deedByPayment = {
    unpaid: deedRow({ ...written, coin: "none", stage: "private", requestedPayer: "nobody" }),
    awaiting: deedRow({ ...written, stage: "published" }),
    declined: deedRow({ ...written, stage: "published" }),
  };

  it.each(Object.entries(deedByPayment))("makes a copy of an %s deed the taker's own unpaid draft", (payment, deed) => {
    const publications: Publication[] = [];
    if (payment === "declined") declinePublication({ items: memoryTable([deed]), publications: memoryTable(publications) }, "deeds", deed, nextTime());
    const [fundedDeed] = new Publications(publications).withApprovedFunding([deed]);
    expect(new Publications(publications).deedPaymentOf(fundedDeed).kind).toBe(payment);
    expect(storeWith(deed).take("ann", fundedDeed)).toMatchObject({ ownerId: "ann", origin: "written", stage: "private", payer: "nobody", requestedPayer: "nobody", coin: "none" });
  });

  it("never makes a sponsor pay themselves for a copy of their own offer", () => {
    const bobsCopy = deedRow({ ownerId: "bob", origin: "store", payer: "sponsor", sponsorId: "ann" });
    expect(storeWith(bobsCopy).take("ann", bobsCopy)).toMatchObject({ payer: "nobody", stage: "private" });
  });
});

describe("adding a deed from another player's own category", () => {
  it("puts the copy under the same path in the taker's own categories, and reuses it the next time", () => {
    const deed = deedRow({ ownerId: "bob", categoryId: "swimming" });
    const store = storeWith(deed);
    store.categories.push(
      { id: "sport", name: "Sport", side: "earn", icon: "star", order: 0 } as Category,
      { id: "swimming", name: "Swimming", parentId: "sport", side: "earn", icon: "waves", color: "#00f", order: 0, ownerId: "bob" } as Category,
    );
    const copies = [store.take("ann", deed), store.take("ann", deed)];
    const annsCategories = store.categories.filter((category) => category.ownerId === "ann");
    expect(annsCategories).toEqual([expect.objectContaining({ name: "Swimming", parentId: "sport", icon: "waves", color: "#00f" })]);
    expect(copies.map((copy) => copy.categoryId)).toEqual([annsCategories[0].id, annsCategories[0].id]);
  });
});

describe("hasAgreedTermsChanged", () => {
  const deed = deedRow({ name: "Read", examples: ["A chapter"], coin: "gold", repeat: "never" });

  it("is true when the name, examples or coin the payer agreed to change", () => {
    expect(hasAgreedTermsChanged(deed, { ...deed, name: "Read twice" })).toBe(true);
    expect(hasAgreedTermsChanged(deed, { ...deed, examples: ["A book"] })).toBe(true);
    expect(hasAgreedTermsChanged(deed, { ...deed, coin: "unique" })).toBe(true);
  });

  it("is true when the author changes who pays for it, in both directions", () => {
    expect(hasAgreedTermsChanged(deed, { ...deed, requestedPayer: "owner" })).toBe(true);
    expect(hasAgreedTermsChanged({ ...deed, requestedPayer: "owner" }, deed)).toBe(true);
  });

  it("is false when only the time estimate changes", () => {
    expect(hasAgreedTermsChanged(deed, { ...deed, estimate: 45 })).toBe(false);
  });

  it("is false when only where the deed sits on the board changes", () => {
    const moved = { ...deed, ...placementFor("repeatable:week", new Date()), order: 7, archived: true };
    expect(hasAgreedTermsChanged(deed, moved)).toBe(false);
  });
});

describe("the store as a mirror of everyone's lists", () => {
  const memberIds = new Set(["ann", "bob"]);

  it("shows each player's whole list, whoever pays for it, once per deed and in the category the player keeps it in", () => {
    const written = { ownerId: "ann", origin: "written", payer: "nobody" } as const;
    const deeds = [
      storeDeedRow({ name: "Dishes" }),
      deedRow({ ...written, name: "Draft", stage: "private", categoryId: "a" }),
      deedRow({ ...written, name: "Published", stage: "published", categoryId: "b" }),
      deedRow({ ...written, name: "Sponsored", stage: "sponsored", categoryId: "c" }),
      deedRow({ ownerId: "ann", name: "Taken", categoryId: undefined }),
      deedRow({ ownerId: "ann", name: "Archived", archived: true }),
      deedRow({ ownerId: "bob", name: "Bob's" }),
    ];
    const { commonDeeds, deedsByOwnerId } = storeSectionsOf(storeDeedsOf(deeds), memberIds);
    expect(commonDeeds.map((deed) => deed.name)).toEqual(["Dishes"]);
    expect(deedsByOwnerId.get("ann")).toEqual(worksheetOf(deeds, "ann"));
    expect(deedsByOwnerId.get("ann")?.map((deed) => [deed.name, deed.categoryId])).toEqual([["Draft", "a"], ["Published", "b"], ["Sponsored", "c"], ["Taken", undefined]]);
    expect(deedsByOwnerId.get("bob")?.map((deed) => deed.name)).toEqual(["Bob's"]);
  });

  it("keeps showing the deeds of someone who is no longer a member, under Common", () => {
    const { commonDeeds } = storeSectionsOf(storeDeedsOf([deedRow({ name: "Laundry", ownerId: "gone" })]), memberIds);
    expect(commonDeeds.map((deed) => deed.name)).toEqual(["Laundry"]);
  });

  it("names the paying player to everyone but that player", () => {
    const offered = deedRow({ ownerId: "ann", stage: "sponsored", origin: "written", payer: "nobody" });
    const publications = new Publications([]);
    expect(publications.deedPaymentSeenBy("bob", offered)).toEqual({ kind: "sponsor", sponsorId: "ann" });
    expect(publications.deedPaymentSeenBy("ann", offered)).toEqual({ kind: "offered" });
  });
});
