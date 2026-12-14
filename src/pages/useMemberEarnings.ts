import { useCallback, useMemo } from "react";
import { levelOf } from "@levkobe/c7one-dev/progression";
import { useEarnRecords, useMemberStats, useWorksheet } from "../commands/commands";
import { useRows, type Deed } from "../data/data";
import { rowById, standingOf, visibleDeeds, type StandingContext } from "../derived/derived";
import type { EarnMode } from "../rules/rules";

export function useCurrentStreakOf(memberId: string) {
  const stats = useMemberStats(memberId);
  const currentStreakByDeedId = useMemo(
    () => new Map(stats.streaks().map((deedStreak) => [deedStreak.deed.id, deedStreak.current])),
    [stats],
  );
  return useCallback((deed: Deed) => currentStreakByDeedId.get(deed.id) ?? 0, [currentStreakByDeedId]);
}

export function useMemberEarnings(memberId: string, mode: EarnMode = "all") {
  const records = useEarnRecords();
  const worksheet = useWorksheet(memberId);
  const [settings] = useRows("settings");
  const levelScale = settings?.levelScale ?? "fibonacci";
  const deedById = useMemo(() => rowById(worksheet), [worksheet]);
  const standingContext = useMemo<StandingContext>(
    () => ({ memberId, records, now: new Date() }),
    [memberId, records],
  );
  return {
    records,
    deedById,
    worksheet,
    standingContext,
    standingOfDeed: useCallback((deed: Deed) => standingOf(deed, standingContext), [standingContext]),
    visible: useMemo(() => visibleDeeds(worksheet, memberId, records), [worksheet, memberId, records]),
    metricsOf: useCallback(
      (deed: Deed) => records.deedMetrics(deed, memberId, mode),
      [records, memberId, mode],
    ),
    levelOfCompletions: useCallback((completions: number) => levelOf(completions, levelScale).level, [levelScale]),
  };
}
