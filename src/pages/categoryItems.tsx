import { DynamicIcon, type IconName } from "lucide-react/dynamic";
import type { Category } from "../data/data";
import type { CategoryColors } from "../look/look";
import type { Side } from "../rules/rules";

export function categoryItemsOfSide(
  categories: readonly Category[],
  side: Side,
  colors: CategoryColors,
) {
  return categories
    .filter((category) => category.side === side)
    .map((category) => ({
      value: category.id,
      label: category.name,
      icon: (
        <DynamicIcon
          name={category.icon as IconName}
          style={{ color: colors.colorOf(category.id) }}
          className="size-4"
        />
      ),
    }));
}
