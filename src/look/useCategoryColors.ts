import type { Category } from "../data/data";
import { useRows } from "../data/data";
import { CategoryColors } from "./CategoryColors";

const colorsByCategories = new WeakMap<readonly Category[], CategoryColors>();

export function useCategoryColors(): CategoryColors {
  const categories = useRows("categories");
  let colors = colorsByCategories.get(categories);
  if (!colors) {
    colors = new CategoryColors(categories);
    colorsByCategories.set(categories, colors);
  }
  return colors;
}
