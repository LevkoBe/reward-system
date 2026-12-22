import { describe, expect, it } from "vitest";
import { todoListMarkdownOf } from "@levkobe/c7one-dev/todo-list";
import type { Category, Deed } from "../../data/data";
import { deedRow } from "../../commands/__tests__/memoryGroup";
import { deedTodoSectionsOf, type DeedProgress } from "../derived";

const chores = { id: "chores", name: "Chores", side: "earn", order: 0 } as Category;
const kitchen = { id: "kitchen", name: "Kitchen", side: "earn", parentId: "chores", order: 0 } as Category;
const categories = [chores, kitchen];

function markdownOf(deeds: readonly Deed[], progress?: DeedProgress) {
  return todoListMarkdownOf(deedTodoSectionsOf(deeds, categories, progress));
}

describe("deedTodoSectionsOf", () => {
  it("puts uncategorized deeds first and each category under its parent's heading", () => {
    const dishes = deedRow({ name: "Dishes", categoryId: "kitchen" });
    const trash = deedRow({ name: "Trash", categoryId: "chores" });
    const reading = deedRow({ name: "Reading", categoryId: undefined });
    expect(markdownOf([dishes, trash, reading])).toBe(
      "- [ ] Reading\n\n# Chores\n- [ ] Trash\n\n## Kitchen\n- [ ] Dishes\n",
    );
  });

  it("nests the steps and ticks done deeds and ticked steps", () => {
    const dishes = deedRow({ name: "Dishes", categoryId: "chores", steps: ["Soak", "Rinse"] });
    const trash = deedRow({ name: "Trash", categoryId: "chores" });
    const progress: DeedProgress = {
      isDoneOf: (deed) => deed.id === trash.id,
      tickedStepsOf: () => new Set(["Soak"]),
    };
    expect(markdownOf([dishes, trash], progress)).toBe(
      "# Chores\n- [ ] Dishes\n  - [x] Soak\n  - [ ] Rinse\n- [x] Trash\n",
    );
  });

  it("treats a deed in a missing category as uncategorized", () => {
    const lost = deedRow({ name: "Lost", categoryId: "gone" });
    expect(markdownOf([lost])).toBe("- [ ] Lost\n");
  });
});
