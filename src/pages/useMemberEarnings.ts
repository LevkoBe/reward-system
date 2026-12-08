import { useCallback, useMemo } from "react";
import { useEarnRecords } from "../commands/commands";
import { useRows, type Deed } from "../data/data";
import { visibleDeeds } from "../derived/derived";
import type { EarnMode } from "../rules/rules";

export function useMemberEarnings(memberId: string, mode: EarnMode = "all") {
  const records = useEarnRecords();
  const deeds = useRows("deeds");
  const deedById = useMemo(
    () => new Map(deeds.map((deed) => [deed.id, deed])),
    [deeds],
  );
  return {
    records,
    deedById,
    visible: useMemo(
      () => visibleDeeds(deeds, memberId, records),
      [deeds, memberId, records],
    ),
    metricsOf: useCallback(
      (deed: Deed) => records.deedMetrics(deed, memberId, mode),
      [records, memberId, mode],
    ),
  };
}
