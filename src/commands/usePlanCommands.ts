import { useRows, useTable, type Deed } from "../data/data";
import { nextOrder, type DeedCard, type DeedColumn } from "../derived/derived";
import { addSteps, createDeedIn, placeDeed } from "./planCommands";
import { useEarnCommands } from "./useEarnCommands";

export function usePlanCommands(memberId: string) {
  const deedRows = useRows("deeds");
  const deeds = useTable("deeds");
  const { claim, skip, unskip, miss, unmiss } = useEarnCommands();

  return {
    createDeedIn: (column: DeedColumn, name: string, schedule?: string) =>
      createDeedIn(deeds, memberId, name, column, nextOrder(deedRows), { schedule }),
    moveCard: (card: DeedCard, to: DeedColumn, order: number, schedule?: string) =>
      placeDeed(deeds, card, to, order, { schedule }),
    tick: (deed: Deed) => claim(memberId, deed, 1),
    miss: (deed: Deed) => miss(memberId, deed),
    unmiss: (deed: Deed) => unmiss(memberId, deed),
    skip: (deed: Deed) => skip(memberId, deed),
    unskip: (deed: Deed) => unskip(memberId, deed),
    addSteps: (deed: Deed, steps: readonly string[]) => addSteps(deeds, deed, steps),
  };
}
