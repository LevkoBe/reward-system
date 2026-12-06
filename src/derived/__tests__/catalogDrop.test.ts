import { describe, expect, it } from "vitest";
import type { Category } from "../../data/data";
import { catalogDropUpdates } from "../derived";

const chores = { id: "chores", name: "Chores", side: "earn", order: 0 } as Category;
const kitchen = { id: "kitchen", name: "Kitchen", side: "earn", parentId: "chores", order: 0 } as Category;
const school = { id: "school", name: "School", side: "earn", order: 1 } as Category;
const categories = [chores, kitchen, school];
const items = [
  { id: "dishes", categoryId: "chores", order: 0 },
  { id: "trash", categoryId: "chores", order: 1 },
  { id: "reading", categoryId: "school", order: 0 },
];
const rows = { categories, items };

describe("catalog drops", () => {
  it("moves an item onto a category to the end of that category", () => {
    expect(catalogDropUpdates({ kind: "item", id: "dishes" }, { kind: "category", id: "school" }, rows)).toEqual([
      { kind: "item", id: "dishes", patch: { categoryId: "school", order: 1 } },
    ]);
  });

  it("puts an item dropped on a sibling before it and renumbers the rest", () => {
    expect(catalogDropUpdates({ kind: "item", id: "trash" }, { kind: "item", id: "dishes" }, rows)).toEqual([
      { kind: "item", id: "trash", patch: { categoryId: "chores", order: 0 } },
      { kind: "item", id: "dishes", patch: { order: 1 } },
    ]);
  });

  it("nests a category under another category", () => {
    expect(catalogDropUpdates({ kind: "category", id: "school" }, { kind: "category", id: "chores" }, rows)).toEqual([
      { kind: "category", id: "school", patch: { parentId: "chores", order: 1 } },
    ]);
  });

  it("refuses to nest a category under its own descendant", () => {
    expect(catalogDropUpdates({ kind: "category", id: "chores" }, { kind: "category", id: "kitchen" }, rows)).toEqual([]);
  });
});
