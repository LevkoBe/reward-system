import { subtreeIdsOf } from "@levkobe/c7one-dev/data";
import type { Category, Deed, Reward } from "../data/data";

export interface Catalog {
  categories: readonly Category[];
  deeds: readonly Deed[];
  rewards: readonly Reward[];
}

export interface CategoryTreeContent {
  categoryIds: readonly string[];
  deeds: readonly Deed[];
  rewards: readonly Reward[];
}

export function categoryTreeContent({ categories, deeds, rewards }: Catalog, rootId: string): CategoryTreeContent {
  const categoryIds = subtreeIdsOf(categories, "parentId", rootId);
  const isInTree = (row: Deed | Reward) => row.categoryId !== undefined && categoryIds.has(row.categoryId);
  return { categoryIds: [...categoryIds], deeds: deeds.filter(isInTree), rewards: rewards.filter(isInTree) };
}

export function isEmptyTree({ categoryIds, deeds, rewards }: CategoryTreeContent): boolean {
  return categoryIds.length === 1 && deeds.length === 0 && rewards.length === 0;
}
