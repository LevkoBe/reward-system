import type { TodoItem, TodoSection } from "@levkobe/c7one-dev/todo-list";
import type { Category, Deed } from "../data/data";
import { categoriesOfSideInTreeOrder, pathByCategoryId, placedCategoryIds } from "./categoryChain";
import { groupedBy } from "./rowMath";

export interface DeedProgress {
  isDoneOf: (deed: Deed) => boolean;
  tickedStepsOf: (deed: Deed) => ReadonlySet<string>;
}

export const noDeedProgress: DeedProgress = { isDoneOf: () => false, tickedStepsOf: () => new Set() };

const uncategorizedKey = "";

function todoItemOf(deed: Deed, progress: DeedProgress): TodoItem {
  const tickedSteps = progress.tickedStepsOf(deed);
  return {
    text: deed.name,
    isChecked: progress.isDoneOf(deed),
    children: (deed.steps ?? []).map((step) => ({ text: step, isChecked: tickedSteps.has(step), children: [] })),
  };
}

function sectionKeysInTreeOrder(categories: readonly Category[]): string[] {
  return [uncategorizedKey, ...categoriesOfSideInTreeOrder(categories, "earn").map(({ row }) => row.id)];
}

export function deedTodoSectionsOf(
  deeds: readonly Deed[],
  categories: readonly Category[],
  progress: DeedProgress = noDeedProgress,
): TodoSection[] {
  const placedIds = placedCategoryIds(categories, "earn");
  const sectionKeyOf = (deed: Deed) =>
    deed.categoryId !== undefined && placedIds.has(deed.categoryId) ? deed.categoryId : uncategorizedKey;
  const deedsBySectionKey = groupedBy(deeds, sectionKeyOf);
  const pathOfCategoryId = pathByCategoryId(categories);
  return sectionKeysInTreeOrder(categories)
    .filter((key) => deedsBySectionKey.has(key))
    .map((key) => ({
      headingPath: pathOfCategoryId.get(key) ?? [],
      items: deedsBySectionKey.get(key)!.map((deed) => todoItemOf(deed, progress)),
    }));
}
