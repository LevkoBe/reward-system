import { DynamicIcon, type IconName } from "lucide-react/dynamic";
import type { Category } from "../data/data";
import { categoriesOfSideInTreeOrder } from "../derived/derived";
import type { CategoryColors } from "../look/look";
import type { Side } from "../rules/rules";

export function categoryItemsOfSide(
  categories: readonly Category[],
  side: Side,
  colors: CategoryColors,
) {
  return categoriesOfSideInTreeOrder(categories, side).map(
    ({ row: category, depth }) => ({
      value: category.id,
      label: category.name,
      depth,
      icon: (
        <DynamicIcon
          name={category.icon as IconName}
          style={{ color: colors.colorOf(category.id) }}
          className="size-4"
        />
      ),
    }),
  );
}
