import { useMemo } from "react";
import { Filter, Tag } from "lucide-react";
import { Icon, MultiSelect } from "@levkobe/c7one-dev";
import { useItemsInView } from "../commands/commands";
import { useRows } from "../data/data";
import { tagsOf, uncategorizedId } from "../derived/derived";
import { useI18n } from "../i18n/i18n";
import { tagColor, useCategoryColors } from "../look/look";
import { deedKinds, type Side } from "../rules/rules";
import { itemTableBySide } from "./catalogFields";
import type { CatalogView } from "./catalogView";
import { categoryItemsOfSide } from "./categoryItems";

const facets = ["kind", "category", "tag"] as const;
type Facet = (typeof facets)[number];

const viewKeyByFacet = { kind: "kinds", category: "categoryIds", tag: "tags" } as const satisfies Record<Facet, keyof CatalogView>;

function facetValue(facet: Facet, value: string): string {
  return `${facet}:${value}`;
}

function valuesOfFacet(facetValues: readonly string[], facet: Facet): string[] {
  const prefix = facetValue(facet, "");
  return facetValues.filter((value) => value.startsWith(prefix)).map((value) => value.slice(prefix.length));
}

function facetGroup<Item extends { value: string }>(label: string, facet: Facet, items: readonly Item[]) {
  return { label, items: items.map((item) => ({ ...item, value: facetValue(facet, item.value) })) };
}

function viewWithFacetValues(view: CatalogView, shownFacets: readonly Facet[], facetValues: readonly string[]): CatalogView {
  const changes = Object.fromEntries(shownFacets.map((facet) => [viewKeyByFacet[facet], valuesOfFacet(facetValues, facet)]));
  return { ...view, ...changes };
}

function useCategoryItems(side: Side) {
  const { t } = useI18n();
  const categories = useRows("categories");
  const colors = useCategoryColors();
  return useMemo(
    () => [...categoryItemsOfSide(categories, side, colors), { value: uncategorizedId, label: t("category.uncategorized") }],
    [categories, side, colors, t],
  );
}

function useTagItems(side: Side, memberId: string) {
  const taggedRows = useItemsInView(itemTableBySide[side], memberId);
  return useMemo(
    () =>
      tagsOf(taggedRows).map((tag) => ({
        value: tag,
        label: tag,
        icon: <Icon icon={Tag} style={{ color: tagColor(tag) }} className="size-4" />,
      })),
    [taggedRows],
  );
}

function useKindItems() {
  const { t } = useI18n();
  return deedKinds.map((value) => ({ value, label: t(`choice.kind.${value}`) }));
}

interface CatalogFilterSelectProps {
  side: Side;
  memberId: string;
  view: CatalogView;
  onViewChange: (view: CatalogView) => void;
  isKindShown?: boolean;
}

export function CatalogFilterSelect({ side, memberId, view, onViewChange, isKindShown = false }: CatalogFilterSelectProps) {
  const { t } = useI18n();
  const kindItems = useKindItems();
  const categoryItems = useCategoryItems(side);
  const tagItems = useTagItems(side, memberId);
  const itemsByFacet = { kind: kindItems, category: categoryItems, tag: tagItems };
  const shownFacets = facets.filter((facet) => facet !== "kind" || isKindShown);
  const groups = shownFacets.filter((facet) => itemsByFacet[facet].length > 0).map((facet) => facetGroup(t(`filter.${facet}`), facet, itemsByFacet[facet]));
  const values = shownFacets.flatMap((facet) => view[viewKeyByFacet[facet]].map((value) => facetValue(facet, value)));
  return (
    <MultiSelect
      aria-label={t("filter.title")}
      emptyLabel={t("filter.title")}
      icon={Filter}
      items={groups}
      values={values}
      onValuesChange={(facetValues) => onViewChange(viewWithFacetValues(view, shownFacets, facetValues))}
      width="48-"
    />
  );
}
