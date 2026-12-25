import { useTable, type Deed, type Reward } from "../data/data";
import { moveToCategory } from "./catalogCommands";
import type { CatalogItemTable } from "./useBoardCommands";

export function useMoveToCategory(table: CatalogItemTable) {
  const writer = useTable(table);
  return (items: readonly (Deed | Reward)[], categoryId: string | undefined) => moveToCategory(writer, items, categoryId);
}
