import { subtreeIdsOf } from "@levkobe/c7one-dev/data";
import type { Category, Deed, Member, Reward } from "../data/data";
import { categoryChain } from "./categoryChain";
import { canChangeCategory } from "./categoryOwnership";
import { isOwnItemOf } from "./Publications";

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

export interface CategoryTreeDeletion {
  removed: CategoryTreeContent;
  keptItemCount: number;
  keptCategoryCount: number;
}

function withAncestorsInTree(
  usedCategoryIds: readonly (string | undefined)[],
  treeIds: ReadonlySet<string>,
  categories: readonly Category[],
): Set<string> {
  const chainIds = usedCategoryIds.flatMap((categoryId) => categoryChain(categoryId, categories));
  return new Set(chainIds.filter((id) => treeIds.has(id)));
}

export function categoryTreeDeletionBy(member: Member, { categories, deeds, rewards }: Catalog, rootId: string): CategoryTreeDeletion {
  const treeIds = subtreeIdsOf(categories, "parentId", rootId);
  const isInTree = (row: Deed | Reward) => row.categoryId !== undefined && treeIds.has(row.categoryId);
  const isRemoved = (row: Deed | Reward) => isOwnItemOf(row, member);
  const treeDeeds = deeds.filter(isInTree);
  const treeRewards = rewards.filter(isInTree);
  const keptItems = [...treeDeeds, ...treeRewards].filter((row) => !isRemoved(row) && !row.archived);
  const othersCategories = categories.filter((category) => treeIds.has(category.id) && !canChangeCategory(category, member));
  const usedCategoryIds = [...keptItems.map((row) => row.categoryId), ...othersCategories.map((category) => category.id)];
  const keptCategoryIds = withAncestorsInTree(usedCategoryIds, treeIds, categories);
  return {
    removed: {
      categoryIds: [...treeIds].filter((id) => !keptCategoryIds.has(id)),
      deeds: treeDeeds.filter(isRemoved),
      rewards: treeRewards.filter(isRemoved),
    },
    keptItemCount: keptItems.length,
    keptCategoryCount: keptCategoryIds.size,
  };
}

export function isOneEmptyCategory({ removed: { categoryIds, deeds, rewards }, keptCategoryCount }: CategoryTreeDeletion): boolean {
  return keptCategoryCount === 0 && categoryIds.length === 1 && deeds.length === 0 && rewards.length === 0;
}

export function removesNothing({ categoryIds, deeds, rewards }: CategoryTreeContent): boolean {
  return categoryIds.length + deeds.length + rewards.length === 0;
}
