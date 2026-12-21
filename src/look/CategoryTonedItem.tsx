import { cn, Item, toneStripeStyleOf, type ItemProps } from "@levkobe/c7one-dev";
import { useCategoryColors } from "./useCategoryColors";

export function CategoryTonedItem({
  categoryId,
  style,
  className,
  ...itemProps
}: ItemProps & { categoryId: string | undefined }) {
  const color = useCategoryColors().colorOf(categoryId);
  return (
    <Item
      width="fill"
      {...itemProps}
      style={{ ...toneStripeStyleOf(color), ...style }}
      className={cn("px-4 py-2", className)}
    />
  );
}
