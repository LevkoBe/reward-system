import { addDays, dateRangeOf, dayKeyOf, totalByDayKey } from "@levkobe/c7one-dev";
import { isWithin, type TimeWindow } from "@levkobe/c7one-dev/progression";
import type { LedgerEntry } from "../data/data";
import { copperValueOfEntry, lifetimeEntries } from "./balance";
import { daysFrom } from "./daysFrom";
import { sum } from "./rowMath";

export interface DailyEarning {
  day: Date;
  earned: number;
}

export interface MemberDailyEarnings {
  memberId: string;
  days: DailyEarning[];
}

function datedByCompletion(entry: LedgerEntry, completedAtByRequestId: ReadonlyMap<string, string>): LedgerEntry {
  const completedAt = entry.requestId && completedAtByRequestId.get(entry.requestId);
  return completedAt ? { ...entry, at: completedAt } : entry;
}

export function earningsByCompletion(
  memberId: string,
  ledger: readonly LedgerEntry[],
  completedAtByRequestId: ReadonlyMap<string, string>,
): LedgerEntry[] {
  return lifetimeEntries(memberId, ledger).map((entry) => datedByCompletion(entry, completedAtByRequestId));
}

function daysSinceFirstEarning(earnings: readonly LedgerEntry[], window: TimeWindow, now: Date): Date[] {
  const range = dateRangeOf(earnings.map((entry) => new Date(entry.at)));
  if (!range) return [];
  return daysFrom(range.earliest, window.end < now ? addDays(window.end, -1) : now);
}

export function dailyEarningsByMember(
  earningsByMember: ReadonlyMap<string, readonly LedgerEntry[]>,
  window: TimeWindow,
  now: Date,
): MemberDailyEarnings[] {
  const earningsInWindow = [...earningsByMember].map(([memberId, earnings]) => ({
    memberId,
    earnings: earnings.filter((entry) => isWithin(entry.at, window)),
  }));
  const days = daysSinceFirstEarning(earningsInWindow.flatMap(({ earnings }) => earnings), window, now);
  return earningsInWindow
    .filter(({ earnings }) => earnings.length > 0)
    .map(({ memberId, earnings }) => {
      const earnedByDay = totalByDayKey(earnings, (entry) => new Date(entry.at), copperValueOfEntry);
      return { memberId, days: days.map((day) => ({ day, earned: earnedByDay.get(dayKeyOf(day)) ?? 0 })) };
    });
}

export function highestEarnerFirst(members: readonly MemberDailyEarnings[]): MemberDailyEarnings[] {
  const earnedBy = ({ days }: MemberDailyEarnings) => sum(days.map(({ earned }) => earned));
  return [...members].sort((first, second) => earnedBy(second) - earnedBy(first));
}
