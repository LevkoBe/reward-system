import { useMemo } from "react";
import { MultiSelect } from "@levkobe/c7one-dev";
import { useRows } from "../data/data";
import { uncategorizedId } from "../derived/derived";
import { useI18n } from "../i18n/i18n";
import { useCategoryColors } from "../look/look";
import type { Side } from "../rules/rules";
import { categoryItemsOfSide } from "./categoryItems";

function useCategoryItems(side: Side) {
  const { t } = useI18n();
  const categories = useRows("categories");
  const colors = useCategoryColors();
  return useMemo(
    () => [...categoryItemsOfSide(categories, side, colors), { value: uncategorizedId, label: t("category.uncategorized") }],
    [categories, side, colors, t],
  );
}

interface CategoryMultiSelectProps {
  side: Side;
  values: readonly string[];
  onValuesChange: (categoryIds: string[]) => void;
}

export function CategoryMultiSelect({ side, values, onValuesChange }: CategoryMultiSelectProps) {
  const { t } = useI18n();
  return (
    <MultiSelect
      aria-label={t("filter.category")}
      emptyLabel={t("filter.allCategories")}
      items={useCategoryItems(side)}
      values={values}
      onValuesChange={onValuesChange}
      width="40-"
    />
  );
}
