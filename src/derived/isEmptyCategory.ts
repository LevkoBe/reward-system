import type { Category, Deed, Reward } from "../data/data";

export interface Catalog {
  categories: readonly Category[];
  deeds: readonly Deed[];
  rewards: readonly Reward[];
}

export function isEmptyCategory(
  category: Category,
  { categories, deeds, rewards }: Catalog,
): boolean {
  const isIn = (row: { categoryId?: string }) =>
    row.categoryId === category.id;
  return (
    !categories.some((child) => child.parentId === category.id) &&
    !deeds.some(isIn) &&
    !rewards.some(isIn)
  );
}
