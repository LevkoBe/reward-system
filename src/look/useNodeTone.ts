import { useCallback } from "react";
import type { TreeItem } from "@levkobe/c7one-dev/graph";
import { categoryIdOf, type CatalogItem } from "../derived/derived";
import type { ColorBy } from "../rules/rules";
import { useItemColor } from "./useItemColor";

export function useNodeTone(rowById: ReadonlyMap<string, CatalogItem>, colorBy: ColorBy) {
  const colorOf = useItemColor(colorBy);
  return useCallback(
    (item: TreeItem) => colorOf("items" in item ? { categoryId: categoryIdOf(item) } : (rowById.get(item.value) ?? {})),
    [colorOf, rowById],
  );
}
