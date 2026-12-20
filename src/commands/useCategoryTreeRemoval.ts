import { useReadEveryTable, useTable } from "../data/data";
import type { CategoryTreeContent } from "../derived/derived";
import { removeCategoryTree } from "./catalogCommands";

export function useCategoryTreeRemoval() {
  const readEveryTable = useReadEveryTable();
  const categories = useTable("categories");
  const deeds = useTable("deeds");
  const rewards = useTable("rewards");
  return (content: CategoryTreeContent) =>
    removeCategoryTree({ categories, deeds, rewards }, content, readEveryTable().orders);
}
