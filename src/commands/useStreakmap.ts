import { useMemo } from "react";
import type { StreakmapRow } from "../derived/derived";
import { useEarnRecords } from "./useEarnRecords";
import { useMemberStats } from "./useMemberStats";

export function useStreakmap(memberId: string): StreakmapRow[] {
  const records = useEarnRecords();
  const stats = useMemberStats(memberId);
  return useMemo(() => stats.streakmap(records.skipsAndMisses(memberId)), [stats, records, memberId]);
}
