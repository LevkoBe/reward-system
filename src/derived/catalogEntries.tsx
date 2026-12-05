import { DynamicIcon, type IconName } from "lucide-react/dynamic";
import type { Entries, GroupEntry, ItemEntry } from "@levkobe/c7one-dev";
import type { Category } from "../data/data";
import type { Side } from "../rules/rules";

export type CatalogLeaf = ItemEntry & { value: string; title?: string };
export type CatalogBranch = GroupEntry<CatalogLeaf> & { value: string };
export type EmptyCategories = "hide" | "show";

interface CatalogRow {
  categoryId: string;
}

function categoryIcon(category: Category) {
  return <DynamicIcon name={category.icon as IconName} />;
}

function branchesUnder<Row extends CatalogRow>(
  parentId: string | undefined,
  categories: readonly Category[],
  rows: readonly Row[],
  leafOf: (row: Row) => CatalogLeaf,
  emptyCategories: EmptyCategories,
): CatalogBranch[] {
  return categories
    .filter((category) => category.parentId === parentId)
    .flatMap((category) => {
      const items: Entries<CatalogLeaf> = [
        ...branchesUnder(category.id, categories, rows, leafOf, emptyCategories),
        ...rows.filter((row) => row.categoryId === category.id).map(leafOf),
      ];
      const branch = { value: category.id, label: category.name, icon: categoryIcon(category), items };
      return items.length > 0 || emptyCategories === "show" ? [branch] : [];
    });
}

export function catalogEntries<Row extends CatalogRow>(
  categories: readonly Category[],
  side: Side,
  rows: readonly Row[],
  leafOf: (row: Row) => CatalogLeaf,
  emptyCategories: EmptyCategories = "hide",
): CatalogBranch[] {
  const sideCategories = categories.filter((category) => category.side === side);
  return branchesUnder(undefined, sideCategories, rows, leafOf, emptyCategories);
}
