import { describe, expect, it } from "vitest";
import { todoListOf } from "@levkobe/c7one-dev/todo-list";
import type { Category, Deed } from "../../data/data";
import { bankStoreOwnership, draftDeedFieldsFor, isDraftDeed, isPublic } from "../../derived/derived";
import { pasteDeeds, type NewDeedTarget } from "../commands";
import { deedRow, memoryTable } from "./memoryGroup";

const chores = { id: "chores", name: "Chores", side: "earn", order: 0 } as Category;

function pasteInto(text: string, target: Partial<NewDeedTarget> = {}, existingDeeds: Deed[] = []) {
  const categories = [chores];
  const deeds = [...existingDeeds];
  const tables = { categories: memoryTable(categories), deeds: memoryTable(deeds) };
  const fullTarget: NewDeedTarget = { column: "one-time", ownership: draftDeedFieldsFor("ann"), ...target };
  const pasted = pasteDeeds(tables, { categories: [...categories], deeds: [...deeds] }, todoListOf(text), fullTarget);
  return { pasted, categories };
}

describe("pasteDeeds", () => {
  it("reuses a category of the same name and creates a missing one under it", () => {
    const { pasted, categories } = pasteInto("# Chores\n## Kitchen\n- [ ] Dishes\n");
    const kitchen = categories.find((category) => category.name === "Kitchen")!;
    expect(kitchen).toMatchObject({ parentId: "chores", side: "earn" });
    expect(categories.filter((category) => category.name === "Chores")).toHaveLength(1);
    expect(pasted[0].categoryId).toBe(kitchen.id);
  });

  it("creates a player's missing categories as the player's own, and the bank's as shared", () => {
    const { categories: playerCategories } = pasteInto("# Garden\n- Dig\n");
    const { categories: bankCategories } = pasteInto("# Garden\n- Dig\n", { ownership: bankStoreOwnership });
    expect(playerCategories.find((category) => category.name === "Garden")).toMatchObject({ ownerId: "ann" });
    expect(bankCategories.find((category) => category.name === "Garden")?.ownerId).toBeUndefined();
  });

  it("never puts pasted deeds into another player's own category of the same name", () => {
    const bobsGarden = { id: "bobs", name: "Garden", side: "earn", order: 1, ownerId: "bob" } as Category;
    const categories = [bobsGarden];
    const tables = { categories: memoryTable(categories), deeds: memoryTable<Deed>([]) };
    const [pasted] = pasteDeeds(tables, { categories: [bobsGarden], deeds: [] }, todoListOf("# Garden\n- Dig\n"), { column: "one-time", ownership: draftDeedFieldsFor("ann") });
    expect(categories.find((category) => category.id === pasted.categoryId)).toMatchObject({ name: "Garden", ownerId: "ann" });
  });

  it("places headings under the target category", () => {
    const { pasted, categories } = pasteInto("# Kitchen\n- Dishes\n", { categoryId: "chores" });
    expect(categories.find((category) => category.id === pasted[0].categoryId)).toMatchObject({ name: "Kitchen", parentId: "chores" });
  });

  it("gives a player drafts and the mentor bank deeds", () => {
    const { pasted: drafts } = pasteInto("- Dishes\n");
    const { pasted: bankDeeds } = pasteInto("- Dishes\n", { ownership: bankStoreOwnership });
    expect(isDraftDeed(drafts[0])).toBe(true);
    expect(drafts[0].ownerId).toBe("ann");
    expect(isPublic(bankDeeds[0])).toBe(true);
    expect(bankDeeds[0].payer).toBe("bank");
  });

  it("places the deeds by the target column, after every existing deed", () => {
    const { pasted } = pasteInto("- Dishes\n- Trash\n", { column: "repeatable:week" }, [deedRow({ order: 4 })]);
    expect(pasted.map((deed) => [deed.repeat, deed.order])).toEqual([
      ["week", 5],
      ["week", 6],
    ]);
  });

  it("makes steps of the nested items, flattening the deeper ones", () => {
    const { pasted } = pasteInto("- [x] Dishes\n  - [x] Soak\n    - Scrub\n  - Rinse\n");
    expect(pasted).toHaveLength(1);
    expect(pasted[0]).toMatchObject({ name: "Dishes", steps: ["Soak", "Scrub", "Rinse"] });
  });

  it("turns plain lines into one deed each", () => {
    const { pasted } = pasteInto("Dishes\nTrash\n");
    expect(pasted.map((deed) => deed.name)).toEqual(["Dishes", "Trash"]);
  });
});
