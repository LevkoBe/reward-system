import type { CSSProperties } from "react";
import { cn, Item, softToneSurface, type ItemProps } from "@levkobe/c7one-dev";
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
      style={{ ...style, "--tone": color } as CSSProperties}
      className={cn("c7-round px-2", color && cn(softToneSurface, "border"), className)}
    />
  );
}
