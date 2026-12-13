import { describe, expect, it } from "vitest";
import type { Deed } from "../../data/data";
import { hasAgreedTermsChanged, placementFor } from "../../derived/derived";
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

  it("is false when only where the deed sits on the board changes", () => {
    const moved = { ...deed, ...placementFor("repeatable:week", new Date()), order: 7, archived: true };
    expect(hasAgreedTermsChanged(deed, moved)).toBe(false);
  });
});
