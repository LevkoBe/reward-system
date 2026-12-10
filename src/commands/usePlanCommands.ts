import { useRows, useTable, type Deed } from "../data/data";
import { isRepeatingInPlan, nextOrder, type DeedCard, type DeedColumn } from "../derived/derived";
import { createBacklogDeed, effectsOfMove, hideDeed, placeDeed, unhideDeed } from "./planCommands";
import { useEarnCommands } from "./useEarnCommands";

export function usePlanCommands(memberId: string) {
  const deedRows = useRows("deeds");
  const hiddenRows = useRows("hiddenDeeds");
  const tables = { deeds: useTable("deeds"), hiddenDeeds: useTable("hiddenDeeds") };
  const { claim, skip } = useEarnCommands();

  const moveCard = (card: DeedCard, to: DeedColumn, order: number) => {
    const effects = effectsOfMove(card.column, to);
    if (effects.unhides) unhideDeed(tables, hiddenRows, memberId, card);
    if (effects.hides) hideDeed(tables, memberId, card);
    if (effects.claimStep) claim(memberId, card, effects.claimStep);
    if (effects.placesIn) placeDeed(tables, memberId, card, effects.placesIn, order);
  };

  return {
    createBacklogDeed: (name: string) => createBacklogDeed(tables, memberId, name, nextOrder(deedRows)),
    moveCard,
    tick: (card: DeedCard) => {
      if (card.list === "backlog") placeDeed(tables, memberId, card, "one-time", card.order);
      claim(memberId, card, 1);
    },
    unhide: (deed: Deed) => unhideDeed(tables, hiddenRows, memberId, deed),
    cross: (deed: Deed) => {
      if (isRepeatingInPlan(deed)) skip(memberId, deed);
      else hideDeed(tables, memberId, deed);
    },
  };
}
