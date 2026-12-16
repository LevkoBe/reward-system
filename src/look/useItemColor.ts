import { useCallback } from "react";
import { primaryTagOf, type CatalogItem } from "../derived/derived";
import type { ColorBy, DeedCoin } from "../rules/rules";
import type { CategoryColors } from "./CategoryColors";
import { coinColor } from "./coinColor";
import { tagColor } from "./tagColor";
import { useCategoryColors } from "./useCategoryColors";

export type ColoredItem = CatalogItem & { coin?: DeedCoin };

type ItemColoring = (item: ColoredItem, categoryColors: CategoryColors) => string | undefined;

function primaryTagColorOf(item: ColoredItem): string | undefined {
  const primaryTag = primaryTagOf(item);
  return primaryTag === undefined ? undefined : tagColor(primaryTag);
}

function priceCoinColorOf(item: ColoredItem): string | undefined {
  return item.coin === undefined || item.coin === "none" ? undefined : coinColor(item.coin);
}

const itemColoringByColorBy: Record<ColorBy, ItemColoring> = {
  category: (item, categoryColors) => categoryColors.colorOf(item.categoryId),
  tag: primaryTagColorOf,
  price: priceCoinColorOf,
};

export function useItemColor(colorBy: ColorBy) {
  const categoryColors = useCategoryColors();
  return useCallback((item: ColoredItem) => itemColoringByColorBy[colorBy](item, categoryColors), [colorBy, categoryColors]);
}
