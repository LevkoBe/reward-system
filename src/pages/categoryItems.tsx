import { DynamicIcon, type IconName } from "lucide-react/dynamic";
import { rowsInTreeOrder } from "@levkobe/c7one-dev/data";
import type { Category } from "../data/data";
import type { CategoryColors } from "../look/look";
import type { Side } from "../rules/rules";

export function categoryItemsOfSide(
  categories: readonly Category[],
  side: Side,
  colors: CategoryColors,
) {
  const categoriesOfSide = categories.filter(
    (category) => category.side === side,
  );
  return rowsInTreeOrder(categoriesOfSide, "parentId").map(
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
