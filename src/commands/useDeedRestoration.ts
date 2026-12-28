import { useHistory, useTable } from "../data/data";
import { restoreDeeds } from "./catalogCommands";

export function useDeedRestoration() {
  const deeds = useTable("deeds");
  const { inOneStep } = useHistory();
  return (deedIds: Iterable<string>) => inOneStep(() => restoreDeeds(deeds, deedIds));
}
