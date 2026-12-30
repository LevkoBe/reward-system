import { addDays, dayKeyOf, totalByDayKey } from "@levkobe/c7one-dev";
import { isWithin, streakTurns, type ProgressEvent } from "@levkobe/c7one-dev/progression";
import type { Claim, Deed } from "../data/data";
import { streakmapDayCount } from "../rules/rules";
import { daysFrom } from "./daysFrom";
import { isRepeatable } from "./deedKind";
import { groupedBy } from "./rowMath";
import { streakTurnOptionsOf } from "./streakOptions";

export type StreakmapMark = "done" | "missed" | "skipped";

export interface StreakmapCell {
  date: Date;
  mark?: StreakmapMark;
  streak: number;
}

export interface StreakmapRow {
  deed: Deed;
  currentStreak: number;
  cells: StreakmapCell[];
}

export interface StreakmapSources {
  deeds: readonly Deed[];
  completions: readonly ProgressEvent[];
  skipsAndMisses: readonly Claim[];
  now: Date;
}

function dayKeysOf(claims: readonly Claim[], cause: Claim["cause"]): Set<string> {
  return new Set(claims.filter((claim) => claim.cause === cause).map((claim) => dayKeyOf(new Date(claim.at))));
}

function streakmapRowOf(deed: Deed, completions: readonly ProgressEvent[], skipsAndMisses: readonly Claim[], now: Date): StreakmapRow {
  const turns = streakTurns(completions, { ...streakTurnOptionsOf(deed), now });
  const completionCountByDayKey = totalByDayKey(completions, (completion) => new Date(completion.at), (completion) => completion.amount);
  const missedDayKeys = dayKeysOf(skipsAndMisses, "miss");
  const skippedDayKeys = dayKeysOf(skipsAndMisses, "skip");
  const markOn = (dayKey: string): StreakmapMark | undefined => {
    if ((completionCountByDayKey.get(dayKey) ?? 0) > 0) return "done";
    if (missedDayKeys.has(dayKey)) return "missed";
    return skippedDayKeys.has(dayKey) ? "skipped" : undefined;
  };
  const cells = daysFrom(addDays(now, 1 - streakmapDayCount), now).map((date) => {
    const turn = turns.find((candidate) => isWithin(date, candidate));
    return { date, mark: markOn(dayKeyOf(date)), streak: turn?.length ?? 0 };
  });
  return { deed, currentStreak: cells[cells.length - 1].streak, cells };
}

export function streakmapRowsOf({ deeds, completions, skipsAndMisses, now }: StreakmapSources): StreakmapRow[] {
  const completionsByDeedId = groupedBy(completions, (completion) => completion.key);
  const skipsAndMissesByDeedId = groupedBy(skipsAndMisses, (claim) => claim.deedId);
  return deeds
    .filter(isRepeatable)
    .map((deed) => streakmapRowOf(deed, completionsByDeedId.get(deed.id) ?? [], skipsAndMissesByDeedId.get(deed.id) ?? [], now))
    .filter((row) => row.cells.some((cell) => cell.mark))
    .sort((first, second) => second.currentStreak - first.currentStreak);
}
