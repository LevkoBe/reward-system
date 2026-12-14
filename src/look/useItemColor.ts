import { useCallback } from "react";
import { primaryTagOf, type CatalogItem } from "../derived/derived";
import type { ColorBy } from "../rules/rules";
import { tagColor } from "./tagColor";
import { useCategoryColors } from "./useCategoryColors";

function primaryTagColorOf(item: CatalogItem): string | undefined {
  const primaryTag = primaryTagOf(item);
  return primaryTag === undefined ? undefined : tagColor(primaryTag);
}

export function useItemColor(colorBy: ColorBy) {
  const categoryColors = useCategoryColors();
  return useCallback(
    (item: CatalogItem) => (colorBy === "tag" ? primaryTagColorOf(item) : categoryColors.colorOf(item.categoryId)),
    [colorBy, categoryColors],
  );
}
