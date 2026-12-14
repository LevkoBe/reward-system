import { useRows, useTable, type Deed } from "../data/data";
import { nextOrder, type DayColumn, type DeedCard, type DeedColumn } from "../derived/derived";
import { createDeedIn, placeDeed, unscheduleDeed } from "./planCommands";
import { useEarnCommands } from "./useEarnCommands";

export function usePlanCommands(memberId: string) {
  const deedRows = useRows("deeds");
  const deeds = useTable("deeds");
  const { claim, skip, unskip } = useEarnCommands();

  return {
    createDeedIn: (column: DeedColumn, name: string) => createDeedIn(deeds, memberId, name, column, nextOrder(deedRows)),
    moveCard: (card: DeedCard, to: DeedColumn, order: number) => placeDeed(deeds, card, to, order),
    scheduleDay: (deed: Deed, column: DayColumn) => placeDeed(deeds, deed, column, deed.order),
    unscheduleDeed: (deed: Deed) => unscheduleDeed(deeds, deed),
    tick: (deed: Deed) => claim(memberId, deed, 1),
    cross: (deed: Deed) => skip(memberId, deed),
    unskip: (deed: Deed) => unskip(memberId, deed),
  };
}
