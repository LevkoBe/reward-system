import { describe, expect, it } from "vitest";
import type { Deed } from "../../data/data";
import { hasAgreedTermsChanged, placementFor, Publications, storeCopiesByOwnerId, storeSectionsOf } from "../../derived/derived";
import { addFromStore } from "../commands";
import { deedRow, memoryTable, nextTime, storeDeedRow } from "./memoryGroup";

function storeWith(storeDeed: Deed) {
  const deeds = [storeDeed];
  const table = memoryTable(deeds);
  const fundedDeeds = () => new Publications([]).withApprovedFunding(deeds);
  return { deeds, table, fundedDeeds };
}

describe("adding a bank deed from the store", () => {
  it("makes it the member's own private deed with the store deed's content and no link back to it", () => {
    const stored = storeDeedRow({ name: "Read", examples: ["A chapter"], coin: "gold", repeat: "day", categoryId: "books", authorId: "bob" });
    const store = storeWith(stored);
    const copy = addFromStore(store.table, "ann", stored, 4, nextTime());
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
    expect(copy.authorId).toBeUndefined();
  });

  it("writes only the member's own deed, so a player can add it in a shared group", () => {
    const stored = storeDeedRow({ name: "Read" });
    const store = storeWith(stored);
    addFromStore(store.table, "ann", stored, 0, nextTime());
    expect(store.deeds.filter((deed) => deed.ownerId !== "ann")).toEqual([stored]);
  });

  it("is paid by the bank at the store price without waiting for a review", () => {
    const stored = storeDeedRow({ coin: "gold" });
    const store = storeWith(stored);
    const copy = addFromStore(store.table, "ann", stored, 0, nextTime());
    expect(store.fundedDeeds().find((deed) => deed.id === copy.id)).toMatchObject({ payer: "bank", coin: "gold" });
  });

  it("lists the copy under its member for the mentor, while the store deed stays under its author", () => {
    const stored = storeDeedRow({ name: "Read", authorId: "bob" });
    const store = storeWith(stored);
    addFromStore(store.table, "ann", stored, 0, nextTime());
    expect(storeCopiesByOwnerId(store.deeds).get("ann")?.map((deed) => deed.name)).toEqual(["Read"]);
    expect(storeSectionsOf([stored], new Set(["ann", "bob"])).deedsByAuthorId.get("bob")?.map((deed) => deed.name)).toEqual(["Read"]);
  });

  it("keeps the time estimate", () => {
    const stored = storeDeedRow({ estimate: 120 });
    expect(addFromStore(storeWith(stored).table, "ann", stored, 0, nextTime())).toMatchObject({ estimate: 120 });
  });

  it("keeps the copy as it was when the mentor later edits the store deed, and the store deed as it was when the copy is edited", () => {
    const stored = storeDeedRow({ name: "Read", coin: "gold" });
    const store = storeWith(stored);
    const copy = addFromStore(store.table, "ann", stored, 0, nextTime());
    store.table.update(stored.id, { name: "Read a book", coin: "silver" });
    store.table.update(copy.id, { name: "Read a comic" });
    expect(store.deeds.find((deed) => deed.id === stored.id)).toMatchObject({ name: "Read a book", coin: "silver" });
    expect(store.deeds.find((deed) => deed.id === copy.id)).toMatchObject({ name: "Read a comic", coin: "gold" });
  });
});

describe("adding a player's sponsored deed from the store", () => {
  it("makes the sponsor pay for the copy and asks the bank for nothing", () => {
    const sponsored = deedRow({ ownerId: "bob", stage: "sponsored", origin: "written", payer: "nobody", requestedPayer: "owner" });
    const copy = addFromStore(storeWith(sponsored).table, "ann", sponsored, 0, nextTime());
    expect(copy).toMatchObject({ ownerId: "ann", origin: "store", payer: "sponsor", sponsorId: "bob", requestedPayer: "bank" });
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

describe("store sections", () => {
  const sectionNamesOf = (deeds: Deed[]) => {
    const { commonDeeds, deedsByAuthorId } = storeSectionsOf(deeds, new Set(["ann", "bob"]));
    return { common: commonDeeds.map((deed) => deed.name), byAuthor: Object.fromEntries([...deedsByAuthorId].map(([authorId, authored]) => [authorId, authored.map((deed) => deed.name)])) };
  };

  it("puts the mentor's entries in Common and each player's approved and sponsored deeds in that player's section", () => {
    const deeds = [
      storeDeedRow({ name: "Dishes" }),
      storeDeedRow({ name: "Laundry", authorId: "ann" }),
      deedRow({ name: "Car wash", ownerId: "ann", stage: "sponsored", origin: "written", payer: "nobody" }),
      deedRow({ name: "Garden", ownerId: "bob", stage: "sponsored", origin: "written", payer: "nobody" }),
    ];
    expect(sectionNamesOf(deeds)).toEqual({ common: ["Dishes"], byAuthor: { ann: ["Laundry", "Car wash"], bob: ["Garden"] } });
  });

  it("lists the entries of authors who are no longer members under Common", () => {
    const deeds = [storeDeedRow({ name: "Laundry", authorId: "gone" }), storeDeedRow({ name: "Dishes", authorId: "bob" })];
    expect(sectionNamesOf(deeds)).toEqual({ common: ["Laundry"], byAuthor: { bob: ["Dishes"] } });
  });

  it("moves an entry to Common when the mentor clears its author, and back when the author is set again", () => {
    const deeds = [storeDeedRow({ name: "Laundry", authorId: "ann" })];
    const table = memoryTable(deeds);
    table.update(deeds[0].id, { authorId: undefined });
    expect(sectionNamesOf(deeds)).toEqual({ common: ["Laundry"], byAuthor: {} });
    table.update(deeds[0].id, { authorId: "ann" });
    expect(sectionNamesOf(deeds)).toEqual({ common: [], byAuthor: { ann: ["Laundry"] } });
  });
});
