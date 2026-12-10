import { useCallback } from "react";
import type { TreeItem, TreeMetrics } from "@levkobe/c7one-dev/graph";
import type { CatalogBranch } from "../derived/derived";
import { useCategoryColors } from "./useCategoryColors";

export function useNodeShade(rowById: ReadonlyMap<string, { categoryId?: string }>) {
  const colors = useCategoryColors();
  return useCallback(
    (item: TreeItem, metrics: TreeMetrics) =>
      colors.shadeOf(
        "items" in item ? (item as CatalogBranch).value : rowById.get(item.value)?.categoryId,
        metrics.value,
      ),
    [colors, rowById],
  );
}
