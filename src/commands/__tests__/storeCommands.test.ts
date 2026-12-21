import { describe, expect, it } from "vitest";
import type { Deed } from "../../data/data";
import { hasAgreedTermsChanged, placementFor, storeSectionsOf } from "../../derived/derived";
import { addFromStore } from "../commands";
import { deedRow, memoryTable, nextTime, storeDeedRow } from "./memoryGroup";

function storeWith(storeDeed: Deed) {
  const deeds = [storeDeed];
  return { deeds, table: memoryTable(deeds) };
}

describe("adding a deed from the store", () => {
  it("copies its content into the member's own deed, paid by the bank", () => {
    const stored = storeDeedRow({ name: "Read", examples: ["A chapter"], coin: "gold", repeat: "day", categoryId: "books" });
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
      payer: "bank",
      archived: false,
      order: 4,
    });
    expect(copy.id).not.toBe(stored.id);
  });

  it("keeps the time estimate but neither the author nor the offer to pay", () => {
    const stored = storeDeedRow({ estimate: 120, authorId: "bob" });
    const copy = addFromStore(storeWith(stored).table, "ann", stored, 0, nextTime());
    expect(copy).toMatchObject({ estimate: 120, requestedPayer: "bank" });
    expect(copy.authorId).toBeUndefined();
    const sponsored = deedRow({ ownerId: "bob", stage: "sponsored", origin: "written", payer: "nobody", requestedPayer: "owner" });
    expect(addFromStore(storeWith(sponsored).table, "ann", sponsored, 0, nextTime()).requestedPayer).toBe("bank");
  });

  it("makes the sponsor of a player's store deed pay for the copy", () => {
    const sponsored = deedRow({ ownerId: "bob", stage: "sponsored", origin: "written", payer: "nobody" });
    const copy = addFromStore(storeWith(sponsored).table, "ann", sponsored, 0, nextTime());
    expect(copy).toMatchObject({ payer: "sponsor", sponsorId: "bob" });
  });

  it("keeps the copy as it was when the mentor later edits the store deed, and the store deed as it was when the copy is edited", () => {
    const stored = storeDeedRow({ name: "Read", coin: "gold" });
    const store = storeWith(stored);
    const copy = addFromStore(store.table, "ann", stored, 0, nextTime());
    store.table.update(stored.id, { name: "Read a book", coin: "silver" });
    store.table.update(copy.id, { name: "Read a comic" });
    expect(store.deeds.map((deed) => [deed.name, deed.coin])).toEqual([
      ["Read a book", "silver"],
      ["Read a comic", "gold"],
    ]);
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
