import { Item, type ItemProps } from "@levkobe/c7one-dev";
import { cn } from "@levkobe/c7one-dev";
import { useCategoryColors } from "./useCategoryColors";

export function CategoryShadedItem({
  categoryId,
  value,
  className,
  ...itemProps
}: ItemProps & { categoryId: string | undefined; value: number }) {
  const colors = useCategoryColors();
  return (
    <Item
      width="fill"
      {...itemProps}
      style={{ backgroundColor: colors.shadeOf(categoryId, value) }}
      className={cn("c7-round px-2", className)}
    />
  );
}
