import { useMemo } from "react";
import { Select } from "@levkobe/c7one-dev";
import { useRows } from "../data/data";
import { useI18n } from "../i18n/i18n";
import { useCategoryColors } from "../look/look";
import type { Side } from "../rules/rules";
import { anyValue } from "./anyValue";
import { categoryItemsOfSide } from "./categoryItems";

interface CategorySelectProps {
  side: Side;
  value: string;
  onSelect: (categoryId: string) => void;
}

export function CategorySelect({ side, value, onSelect }: CategorySelectProps) {
  const { t } = useI18n();
  const categories = useRows("categories");
  const colors = useCategoryColors();
  const items = useMemo(
    () => [
      { value: anyValue, label: t("filter.allCategories") },
      ...categoryItemsOfSide(categories, side, colors),
    ],
    [categories, side, colors, t],
  );
  return (
    <Select
      aria-label={t("filter.category")}
      items={items}
      value={value}
      onSelect={onSelect}
      width="40-"
    />
  );
}
