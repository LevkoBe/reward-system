import { periodWindow, sumInPeriod, type TimeWindow } from "@levkobe/c7one-dev/progression";
import type { LedgerEntry, Member } from "../data/data";
import { lifetimeEntries } from "./balance";

export const leaderboardPeriods = ["all", "month", "week"] as const;
export type LeaderboardPeriod = (typeof leaderboardPeriods)[number];

export interface Standing {
  member: Member;
  earned: number;
  rank: number;
}

function earnedWithin(memberId: string, ledger: readonly LedgerEntry[], window: TimeWindow): number {
  const events = lifetimeEntries(memberId, ledger).map((entry) => ({ at: entry.at, amount: entry.amount, key: entry.type }));
  return sumInPeriod(events, window);
}

function withCompetitionRanks(sorted: readonly Omit<Standing, "rank">[]): Standing[] {
  return sorted.map((standing) => ({
    ...standing,
    rank: sorted.findIndex((other) => other.earned === standing.earned) + 1,
  }));
}

export function leaderboard(
  members: readonly Member[],
  ledger: readonly LedgerEntry[],
  window: TimeWindow = periodWindow("all", new Date()),
): Standing[] {
  const standings = members
    .filter((member) => member.role === "player")
    .map((member) => ({ member, earned: earnedWithin(member.id, ledger, window) }))
    .sort((first, second) => second.earned - first.earned);
  return withCompetitionRanks(standings);
}
