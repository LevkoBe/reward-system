import { useHistory, useReadEveryTable, useTable } from "../data/data";
import { removeDuplicates } from "./catalogCommands";

export function useDuplicateRemoval() {
  const deeds = useTable("deeds");
  const readEveryTable = useReadEveryTable();
  const { inOneStep } = useHistory();
  return (removedIds: ReadonlySet<string>) => inOneStep(() => removeDuplicates(deeds, readEveryTable(), removedIds));
}
