import { describe, expect, it } from "vitest";
import { tagFilter, tagsOf } from "../derived";

describe("tags", () => {
  const chores = { tags: ["chores", "home"] };
  const art = { tags: ["art"] };
  const untagged = {};

  it("lists each tag once, in alphabetical order", () => {
    expect(tagsOf([chores, art, untagged, { tags: ["home"] }])).toEqual(["art", "chores", "home"]);
  });

  it("keeps every item when no tag is chosen, and only items with a chosen tag otherwise", () => {
    const items = [chores, art, untagged];
    expect(items.filter(tagFilter([]))).toEqual(items);
    expect(items.filter(tagFilter(["home", "art"]))).toEqual([chores, art]);
    expect(items.filter(tagFilter(["sport"]))).toEqual([]);
  });
});
