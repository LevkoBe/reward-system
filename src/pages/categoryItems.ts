import type { Category } from "../data/data";
import type { Side } from "../rules/rules";

export function categoryItemsOfSide(
  categories: readonly Category[],
  side: Side,
) {
  return categories
    .filter((category) => category.side === side)
    .map((category) => ({ value: category.id, label: category.name }));
}
