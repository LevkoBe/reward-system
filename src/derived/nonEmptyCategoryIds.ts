import type { Category, Deed, Reward } from "../data/data";

export interface Catalog {
  categories: readonly Category[];
  deeds: readonly Deed[];
  rewards: readonly Reward[];
}

export function nonEmptyCategoryIds({ categories, deeds, rewards }: Catalog): ReadonlySet<string> {
  const parentIds = categories.flatMap((category) => (category.parentId ? [category.parentId] : []));
  const itemCategoryIds = [...deeds, ...rewards].flatMap((row) => (row.categoryId ? [row.categoryId] : []));
  return new Set([...parentIds, ...itemCategoryIds]);
}
