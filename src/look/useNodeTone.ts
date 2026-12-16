import { useCallback } from "react";
import type { TreeItem } from "@levkobe/c7one-dev/graph";
import { categoryIdOf } from "../derived/derived";
import type { ColorBy } from "../rules/rules";
import { useItemColor, type ColoredItem } from "./useItemColor";

export function useNodeTone(rowById: ReadonlyMap<string, ColoredItem>, colorBy: ColorBy) {
  const colorOf = useItemColor(colorBy);
  return useCallback(
    (item: TreeItem) => colorOf("items" in item ? { categoryId: categoryIdOf(item) } : (rowById.get(item.value) ?? {})),
    [colorOf, rowById],
  );
}
