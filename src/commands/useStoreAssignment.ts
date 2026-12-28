import { useRows, useTable, type Deed } from "../data/data";
import { nextOrder } from "../derived/derived";
import { addFromStore } from "./storeCommands";

export function useStoreAssignment() {
  const deedRows = useRows("deeds");
  const categoryRows = useRows("categories");
  const tables = { deeds: useTable("deeds"), categories: useTable("categories") };
  return (ownerId: string, storeDeed: Deed) => addFromStore(tables, categoryRows, ownerId, storeDeed, nextOrder(deedRows));
}
