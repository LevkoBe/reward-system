import { useCallback, useMemo } from "react";
import { useEarnRecords, useHiddenDeedIds, useItemsInView } from "../commands/commands";
import { useRows, type Deed } from "../data/data";
import { standingOf, visibleDeeds, type StandingContext } from "../derived/derived";
import type { EarnMode } from "../rules/rules";

function isInPlan(deed: Deed): boolean {
  return deed.list === "plan";
}

export function useMemberEarnings(memberId: string, mode: EarnMode = "all") {
  const records = useEarnRecords();
  const hiddenIds = useHiddenDeedIds(memberId);
  const deeds = useRows("deeds");
  const deedsInView = useItemsInView("deeds", memberId);
  const deedById = useMemo(() => new Map(deeds.map((deed) => [deed.id, deed])), [deeds]);
  const standingContext = useMemo<StandingContext>(
    () => ({ memberId, records, hiddenIds, now: new Date() }),
    [memberId, records, hiddenIds],
  );
  return {
    records,
    deedById,
    deedsInView,
    standingOfDeed: useCallback((deed: Deed) => standingOf(deed, standingContext), [standingContext]),
    visible: useMemo(
      () => visibleDeeds(deedsInView.filter(isInPlan), memberId, records, hiddenIds),
      [deedsInView, memberId, records, hiddenIds],
    ),
    metricsOf: useCallback(
      (deed: Deed) => records.deedMetrics(deed, memberId, mode),
      [records, memberId, mode],
    ),
  };
}
