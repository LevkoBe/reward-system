import type { TodoItem, TodoSection } from "@levkobe/c7one-dev/todo-list";
import type { Category, Deed, NewRowIn } from "../data/data";
import { nextOrder } from "../derived/derived";
import { CategoryResolver } from "./CategoryResolver";
import { newDeedRow, type NewDeedTarget } from "./planCommands";
import { now, type WriterOf } from "./writers";

export interface DeedPasteTables {
  categories: Pick<WriterOf<"categories">, "insert">;
  deeds: Pick<WriterOf<"deeds">, "insert">;
}

export interface DeedPasteRows {
  categories: readonly Category[];
  deeds: readonly Deed[];
}

function descendantTextsOf(item: TodoItem): string[] {
  return item.children.flatMap((child) => [child.text, ...descendantTextsOf(child)]);
}

function stepsOf(item: TodoItem): string[] | undefined {
  const steps = [...new Set(descendantTextsOf(item))];
  return steps.length > 0 ? steps : undefined;
}

export function pasteDeeds(
  tables: DeedPasteTables,
  rows: DeedPasteRows,
  sections: readonly TodoSection[],
  target: NewDeedTarget,
  at = now(),
  today = new Date(),
): Deed[] {
  const ownerId = "ownerId" in target.ownership ? target.ownership.ownerId : undefined;
  const ownedCategories = { insert: (category: NewRowIn<"categories">) => tables.categories.insert({ ...category, ownerId }) };
  const resolver = new CategoryResolver(rows.categories, ownedCategories);
  const firstOrder = nextOrder(rows.deeds);
  const pasted = sections.flatMap((section) => {
    const categoryId = resolver.idOf("earn", section.headingPath, target.categoryId);
    return section.items.map((item) => ({ item, categoryId }));
  });
  return pasted.map(({ item, categoryId }, index) =>
    tables.deeds.insert(
      newDeedRow({ name: item.text, steps: stepsOf(item) }, { ...target, categoryId }, firstOrder + index, at, today),
    ),
  );
}
