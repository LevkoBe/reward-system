import { rowsInTreeOrder } from "@levkobe/c7one-dev/data";
import type { Category } from "../data/data";
import type { Side } from "../rules/rules";

export function categoryChain(
  categoryId: string | undefined,
  categories: readonly Category[],
): string[] {
  const category = categories.find((candidate) => candidate.id === categoryId);
  if (!category) return [];
  return [category.id, ...categoryChain(category.parentId, categories)];
}

export function pathByCategoryId(categories: readonly Category[]): Map<string, string[]> {
  const nameById = new Map(categories.map((category) => [category.id, category.name]));
  return new Map(
    categories.map((category) => [
      category.id,
      categoryChain(category.id, categories)
        .reverse()
        .map((id) => nameById.get(id) ?? ""),
    ]),
  );
}

export function isUnderCategory(
  categoryId: string | undefined,
  ancestorId: string,
  categories: readonly Category[],
): boolean {
  return categoryChain(categoryId, categories).includes(ancestorId);
}

export const uncategorizedId = "uncategorized";

export function placedCategoryIds(categories: readonly Category[], side: Side): Set<string> {
  const categoriesOfSide = categories.filter((category) => category.side === side);
  const placedIds = new Set<string>();
  const placeChildrenOf = (parentId: string | undefined) => {
    for (const category of categoriesOfSide.filter((candidate) => candidate.parentId === parentId)) {
      if (placedIds.has(category.id)) continue;
      placedIds.add(category.id);
      placeChildrenOf(category.id);
    }
  };
  placeChildrenOf(undefined);
  return placedIds;
}

export function pickedCategoryFilter(
  pickedIds: readonly string[],
  categories: readonly Category[],
  side: Side,
): (categoryId: string | undefined) => boolean {
  if (pickedIds.length === 0) return () => true;
  const placedIds = placedCategoryIds(categories, side);
  return (categoryId) => {
    const chain = categoryChain(categoryId, categories);
    const isPlaced = categoryId !== undefined && placedIds.has(categoryId);
    return pickedIds.some((pickedId) => (pickedId === uncategorizedId ? !isPlaced : chain.includes(pickedId)));
  };
}

export function categoriesOfSideInTreeOrder(categories: readonly Category[], side: Side) {
  const categoriesOfSide = categories.filter((category) => category.side === side);
  return rowsInTreeOrder(categoriesOfSide, "parentId");
}
