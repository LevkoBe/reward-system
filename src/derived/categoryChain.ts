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

export function isUnderCategory(
  categoryId: string | undefined,
  ancestorId: string,
  categories: readonly Category[],
): boolean {
  return categoryChain(categoryId, categories).includes(ancestorId);
}

export function isUnderAnyPickedCategory(
  categoryId: string | undefined,
  pickedIds: readonly string[],
  categories: readonly Category[],
): boolean {
  if (pickedIds.length === 0) return true;
  const chain = categoryChain(categoryId, categories);
  return pickedIds.some((pickedId) => chain.includes(pickedId));
}

export function categoriesOfSideInTreeOrder(categories: readonly Category[], side: Side) {
  const categoriesOfSide = categories.filter((category) => category.side === side);
  return rowsInTreeOrder(categoriesOfSide, "parentId");
}
