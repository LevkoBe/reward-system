import { useMemo } from "react";
import { useRows, type Deed } from "../data/data";
import { pathByCategoryId } from "../derived/derived";
import { useI18n } from "../i18n/i18n";

export function useCategoryPathText() {
  const { t } = useI18n();
  const categories = useRows("categories");
  const pathById = useMemo(() => pathByCategoryId(categories), [categories]);
  return ({ categoryId }: Deed) => pathById.get(categoryId ?? "")?.join(" / ") ?? t("category.uncategorized");
}
