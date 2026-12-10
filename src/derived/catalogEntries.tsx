import { DynamicIcon, type IconName } from "lucide-react/dynamic";
import type { Entries, GroupEntry, ItemEntry } from "@levkobe/c7one-dev";
import type { Category } from "../data/data";
import type { Side } from "../rules/rules";
import { byOrder } from "./catalogOrder";

export type CatalogLeaf = ItemEntry & { value: string; title?: string };
export type CatalogBranch<Leaf extends CatalogLeaf = CatalogLeaf> =
  GroupEntry<Leaf> & { value: string };
export type EmptyCategories = "hide" | "show";

interface CatalogRow {
  categoryId?: string;
  order: number;
}

function categoryIcon(category: Category) {
  return <DynamicIcon name={category.icon as IconName} />;
}

function branchesUnder<Row extends CatalogRow, Leaf extends CatalogLeaf>(
  parentId: string | undefined,
  categories: readonly Category[],
  rows: readonly Row[],
  leafOf: (row: Row) => Leaf,
  emptyCategories: EmptyCategories,
): CatalogBranch<Leaf>[] {
  return byOrder(
    categories.filter((category) => category.parentId === parentId),
  ).flatMap((category) => {
    const items: Entries<Leaf> = [
      ...branchesUnder(category.id, categories, rows, leafOf, emptyCategories),
      ...byOrder(rows.filter((row) => row.categoryId === category.id)).map(
        leafOf,
      ),
    ];
    const branch = {
      value: category.id,
      label: category.name,
      icon: categoryIcon(category),
      items,
    };
    return items.length > 0 || emptyCategories === "show" ? [branch] : [];
  });
}

export function catalogEntries<
  Row extends CatalogRow,
  Leaf extends CatalogLeaf = CatalogLeaf,
>(
  categories: readonly Category[],
  side: Side,
  rows: readonly Row[],
  leafOf: (row: Row) => Leaf,
  emptyCategories: EmptyCategories = "hide",
): (CatalogBranch<Leaf> | Leaf)[] {
  const sideCategories = categories.filter(
    (category) => category.side === side,
  );
  const sideCategoryIds = new Set(sideCategories.map((category) => category.id));
  const uncategorized = rows.filter(
    (row) => row.categoryId === undefined || !sideCategoryIds.has(row.categoryId),
  );
  return [
    ...branchesUnder(undefined, sideCategories, rows, leafOf, emptyCategories),
    ...byOrder(uncategorized).map(leafOf),
  ];
}
