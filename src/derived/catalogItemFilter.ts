import type { Category } from "../data/data";
import type { Side } from "../rules/rules";
import { pickedCategoryFilter } from "./categoryChain";
import { tagFilter, type Tagged } from "./tags";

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
