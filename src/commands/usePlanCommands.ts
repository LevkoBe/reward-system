import { useRows, useTable, type Deed } from "../data/data";
import { isInBacklog, isRepeatingInPlan, nextOrder, type DeedCard, type DeedColumn } from "../derived/derived";
import { createBacklogDeed, effectsOfMove, hideDeed, placeDeed, unhideDeed } from "./planCommands";
import type { BacklogQuadrant } from "../rules/rules";
import { useEarnCommands } from "./useEarnCommands";

export function usePlanCommands(memberId: string) {
  const deedRows = useRows("deeds");
  const deeds = useTable("deeds");
  const { claim, skip, unskip } = useEarnCommands();

  const cross = (deed: Deed) => {
    if (isRepeatingInPlan(deed)) skip(memberId, deed);
    else hideDeed(deeds, deed);
  };

  const moveCard = (card: DeedCard, to: DeedColumn, order: number) => {
    const effects = effectsOfMove(card.column, to);
    if (effects.unhides) unhideDeed(deeds, card);
    if (effects.unskips) unskip(memberId, card);
    if (effects.hides) hideDeed(deeds, card);
    if (effects.claimStep) claim(memberId, card, effects.claimStep);
    if (effects.skips && isRepeatingInPlan(card)) skip(memberId, card);
    if (effects.placesIn) placeDeed(deeds, card, effects.placesIn, order);
  };

  return {
    createBacklogDeed: (name: string, quadrant: BacklogQuadrant) =>
      createBacklogDeed(deeds, memberId, name, quadrant, nextOrder(deedRows)),
    moveCard,
    tick: (card: DeedCard) => {
      if (isInBacklog(card)) placeDeed(deeds, card, "one-time", card.order);
      claim(memberId, card, 1);
    },
    unhide: (deed: Deed) => unhideDeed(deeds, deed),
    unskip: (deed: Deed) => unskip(memberId, deed),
    cross,
  };
}
