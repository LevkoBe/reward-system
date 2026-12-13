import { useRows, useTable, type Deed } from "../data/data";
import { nextOrder } from "../derived/derived";
import { addFromStore } from "./storeCommands";

export function useStoreCommands(memberId: string) {
  const deedRows = useRows("deeds");
  const deeds = useTable("deeds");
  return {
    addFromStore: (storeDeed: Deed) => addFromStore(deeds, memberId, storeDeed, nextOrder(deedRows)),
  };
}
