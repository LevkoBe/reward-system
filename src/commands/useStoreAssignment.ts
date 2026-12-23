import { useRows, useTable, type Deed } from "../data/data";
import { nextOrder } from "../derived/derived";
import { addFromStore } from "./storeCommands";

export function useStoreAssignment() {
  const deedRows = useRows("deeds");
  const deeds = useTable("deeds");
  const publications = useTable("publications");
  return (ownerId: string, storeDeed: Deed) => addFromStore({ deeds, publications }, ownerId, storeDeed, nextOrder(deedRows));
}
