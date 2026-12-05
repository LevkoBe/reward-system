import type { LedgerEntry, Member } from "../data/data";
import { lifetimeEarned } from "./balance";

export interface Standing {
  member: Member;
  earned: number;
  rank: number;
}

function entriesSince(ledger: readonly LedgerEntry[], start: Date | undefined): readonly LedgerEntry[] {
  if (!start) return ledger;
  const startTime = start.getTime();
  return ledger.filter((entry) => Date.parse(entry.at) >= startTime);
}

function withCompetitionRanks(sorted: readonly Omit<Standing, "rank">[]): Standing[] {
  return sorted.map((standing) => ({
    ...standing,
    rank: sorted.findIndex((other) => other.earned === standing.earned) + 1,
  }));
}

export function leaderboard(members: readonly Member[], ledger: readonly LedgerEntry[], start?: Date): Standing[] {
  const counted = entriesSince(ledger, start);
  const standings = members
    .filter((member) => member.role === "player")
    .map((member) => ({ member, earned: lifetimeEarned(member.id, counted) }))
    .sort((first, second) => second.earned - first.earned);
  return withCompetitionRanks(standings);
}
