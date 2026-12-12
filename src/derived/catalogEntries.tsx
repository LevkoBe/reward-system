import { CircleDashed } from "lucide-react";
import { DynamicIcon, type IconName } from "lucide-react/dynamic";
import type { Entries, GroupEntry, ItemEntry } from "@levkobe/c7one-dev";
import type { Category } from "../data/data";
import type { Side } from "../rules/rules";
import { byOrder } from "./catalogOrder";
import { placedCategoryIds } from "./categoryChain";

export type CatalogLeaf = ItemEntry & { value: string; title?: string };
export type CatalogBranch<Leaf extends CatalogLeaf = CatalogLeaf> =
  GroupEntry<Leaf> & { kind: "category"; value: string };
export type EmptyCategories = "hide" | "show";

interface CatalogRow {
  categoryId?: string;
  order: number;
}

function isCategoryBranch(item: object): item is CatalogBranch {
  return "kind" in item && item.kind === "category";
}

export function categoryIdOf(item: object): string | undefined {
  return isCategoryBranch(item) ? item.value : undefined;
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
    const branch: CatalogBranch<Leaf> = {
      kind: "category",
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
  uncategorizedLabel: string,
  emptyCategories: EmptyCategories = "hide",
): GroupEntry<Leaf>[] {
  const sideCategories = categories.filter(
    (category) => category.side === side,
  );
  const placedIds = placedCategoryIds(categories, side);
  const uncategorized = rows.filter((row) => row.categoryId === undefined || !placedIds.has(row.categoryId));
  const uncategorizedBranch = { label: uncategorizedLabel, icon: CircleDashed, items: byOrder(uncategorized).map(leafOf) };
  const branches = branchesUnder(undefined, sideCategories, rows, leafOf, emptyCategories);
  return uncategorized.length > 0 ? [...branches, uncategorizedBranch] : branches;
}
