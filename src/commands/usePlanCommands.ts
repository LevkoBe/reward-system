import { useRows, useTable, type Deed } from "../data/data";
import { nextOrder, type DeedCard, type DeedColumn } from "../derived/derived";
import { addStep, createDeedIn, placeDeed } from "./planCommands";
import { useEarnCommands } from "./useEarnCommands";

export function usePlanCommands(memberId: string) {
  const deedRows = useRows("deeds");
  const deeds = useTable("deeds");
  const { claim, skip, unskip } = useEarnCommands();

  return {
    createDeedIn: (column: DeedColumn, name: string) => createDeedIn(deeds, memberId, name, column, nextOrder(deedRows)),
    moveCard: (card: DeedCard, to: DeedColumn, order: number) => placeDeed(deeds, card, to, order),
    tick: (deed: Deed) => claim(memberId, deed, 1),
    cross: (deed: Deed) => skip(memberId, deed),
    unskip: (deed: Deed) => unskip(memberId, deed),
    addStep: (deed: Deed, step: string) => addStep(deeds, deed, step),
  };
}
