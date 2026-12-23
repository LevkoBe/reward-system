import { describe, expect, it } from "vitest";
import type { Category, Member } from "../../data/data";
import { schema } from "../../data/schema";
import { canChangeCategory, catalogEntries, emptyCategoryFilterOf, type CatalogBranch, type CatalogLeaf } from "../derived";

const ann = { id: "ann", name: "Ann", role: "player" } as Member;
const bob = { id: "bob", name: "Bob", role: "player" } as Member;
const admin = { id: "admin", name: "Admin", role: "admin" } as Member;

function categoryRow(id: string, ownerId?: string): Category {
  return { id, name: id, side: "earn", icon: "folder", order: 0, ownerId } as Category;
}

const shared = categoryRow("shared");
const annsOwn = categoryRow("anns", "ann");
const bobsOwn = categoryRow("bobs", "bob");
const leafOf = (row: { id: string; name: string }): CatalogLeaf => ({ value: row.id, label: row.name });

function shownBranchIds(viewerId: string, deeds: { id: string; name: string; categoryId: string; order: number }[] = []): string[] {
  const entries = catalogEntries([shared, annsOwn, bobsOwn], "earn", deeds, leafOf, "Uncategorized", emptyCategoryFilterOf("show", viewerId));
  return (entries as CatalogBranch[]).map((branch) => branch.value);
}

describe("category ownership", () => {
  it("lets a player change only their own categories, and the admin only the shared ones", () => {
    expect([shared, annsOwn, bobsOwn].map((category) => canChangeCategory(category, ann))).toEqual([false, true, false]);
    expect([shared, annsOwn, bobsOwn].map((category) => canChangeCategory(category, admin))).toEqual([true, false, false]);
    expect([shared, annsOwn, bobsOwn].map((category) => canChangeCategory(category, bob))).toEqual([false, false, true]);
  });

  it("shows a viewer the shared and their own empty categories, but not another player's", () => {
    expect(shownBranchIds("ann")).toEqual(["shared", "anns"]);
    expect(shownBranchIds("bob")).toEqual(["shared", "bobs"]);
  });

  it("still shows another player's category once it holds a deed", () => {
    expect(shownBranchIds("ann", [{ id: "d", name: "Dig", categoryId: "bobs", order: 0 }])).toEqual(["shared", "anns", "bobs"]);
  });

  it("creates a category typed into a player's form as that player's own, and into the bank's form as shared", () => {
    const createdFrom = (editedRow: Record<string, unknown>) => schema.deeds.fieldByName.categoryId.refRowFromLabel!("Garden", editedRow, [shared]);
    expect(createdFrom({ ownerId: "ann" })).toMatchObject({ name: "Garden", side: "earn", ownerId: "ann" });
    expect(createdFrom({})).toMatchObject({ name: "Garden", ownerId: undefined });
  });

  it("offers a player's form the shared and the player's own categories only", () => {
    const isOffered = schema.deeds.fieldByName.categoryId.refFilter!;
    expect([shared, annsOwn, bobsOwn].filter((category) => isOffered(category, { ownerId: "ann" })).map((category) => category.id)).toEqual(["shared", "anns"]);
  });
});
