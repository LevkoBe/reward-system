import type { Category } from "../data/data";
import type { Side } from "../rules/rules";
import { pickedCategoryFilter, uncategorizedId } from "./categoryChain";
import { tagFilter, tagsOf, type Tagged } from "./tags";

export interface CatalogItem extends Tagged {
  categoryId?: string;
}

export interface CatalogItemQuery {
  categoryIds: readonly string[];
  tags: readonly string[];
}

export function catalogItemFilter(
  query: CatalogItemQuery,
  categories: readonly Category[],
  side: Side,
): (item: CatalogItem) => boolean {
  const isInQueriedCategories = pickedCategoryFilter(query.categoryIds, categories, side);
  const hasQueriedTag = tagFilter(query.tags);
  return (item) => isInQueriedCategories(item.categoryId) && hasQueriedTag(item);
}

export function queryOfExisting<Query extends CatalogItemQuery>(query: Query, categories: readonly Category[], items: readonly Tagged[]): Query {
  const categoryIds = new Set([uncategorizedId, ...categories.map((category) => category.id)]);
  const tags = new Set(tagsOf(items));
  return {
    ...query,
    categoryIds: query.categoryIds.filter((categoryId) => categoryIds.has(categoryId)),
    tags: query.tags.filter((tag) => tags.has(tag)),
  };
}
