import { useCallback } from "react";
import type { TreeItem } from "@levkobe/c7one-dev/graph";
import { categoryIdOf } from "../derived/derived";
import { useCategoryColors } from "./useCategoryColors";

export function useNodeTone(rowById: ReadonlyMap<string, { categoryId?: string }>) {
  const colors = useCategoryColors();
  return useCallback(
    (item: TreeItem) =>
      colors.colorOf("items" in item ? categoryIdOf(item) : rowById.get(item.value)?.categoryId),
    [colors, rowById],
  );
}
