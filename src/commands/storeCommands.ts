import type { Category, Deed } from "../data/data";
import { categoryChain, copyOwnershipOf, rowById, storeContentOf } from "../derived/derived";
import { isSharedOrOwnedBy, newDeedDefaults } from "../rules/rules";
import { CategoryResolver } from "./CategoryResolver";
import { now, type WriterOf } from "./writers";

export interface StoreTables {
  deeds: Pick<WriterOf<"deeds">, "insert">;
  categories: Pick<WriterOf<"categories">, "insert">;
}

function categoryIdUsableBy(
  memberId: string,
  categoryId: string | undefined,
  categories: readonly Category[],
  writer: StoreTables["categories"],
): string | undefined {
  const category = categories.find((row) => row.id === categoryId);
  if (!category || isSharedOrOwnedBy(category.ownerId, memberId)) return categoryId;
  const categoryById = rowById(categories);
  const chainFromRoot = categoryChain(categoryId, categories).reverse().map((id) => categoryById.get(id)!);
  const lookOf = (_side: Category["side"], path: readonly string[]) => chainFromRoot[path.length - 1];
  return new CategoryResolver(categories, memberId, writer, lookOf).idOf(category.side, chainFromRoot.map(({ name }) => name));
}

export function addFromStore(
  tables: StoreTables,
  categories: readonly Category[],
  memberId: string,
  fundedDeed: Deed,
  order: number,
  at = now(),
): Deed {
  return tables.deeds.insert({
    ...storeContentOf(fundedDeed),
    categoryId: categoryIdUsableBy(memberId, fundedDeed.categoryId, categories, tables.categories),
    ...newDeedDefaults,
    ...copyOwnershipOf(fundedDeed, memberId),
    order,
    archived: false,
    createdAt: at,
  });
}
