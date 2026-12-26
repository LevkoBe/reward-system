import { useMemo } from "react";
import { useItemsInView } from "../commands/commands";
import { useRows } from "../data/data";
import { queryOfExisting } from "../derived/derived";
import type { Side } from "../rules/rules";
import { useGroups } from "../session/session";
import { itemTableBySide } from "./catalogFields";
import { defaultCatalogView, type CatalogView } from "./catalogView";

export interface CatalogFilters {
  view: CatalogView;
}

export const defaultCatalogFilters: CatalogFilters = { view: defaultCatalogView };

export function filtersOverDefaults<Filters extends CatalogFilters>(stored: Partial<Filters> | undefined, defaults: Filters): Filters {
  return { ...defaults, ...stored, view: { ...defaults.view, ...stored?.view } };
}

export function useRememberedFilters<Filters extends CatalogFilters>(side: Side, memberId: string, defaults: Filters) {
  const { currentGroup, rememberFilters } = useGroups();
  const categories = useRows("categories");
  const items = useItemsInView(itemTableBySide[side], memberId);
  const stored = currentGroup?.filtersByMemberId?.[memberId]?.[side] as Partial<Filters> | undefined;
  const filters = useMemo(() => {
    const merged = filtersOverDefaults(stored, defaults);
    return { ...merged, view: queryOfExisting(merged.view, categories, items) };
  }, [stored, defaults, categories, items]);
  const setFilters = (nextFilters: Filters) => {
    if (currentGroup) rememberFilters(currentGroup, memberId, side, nextFilters);
  };
  return [filters, setFilters] as const;
}
