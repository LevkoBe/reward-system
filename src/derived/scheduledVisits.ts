import {
  addDays,
  dayKeyOf,
  startOfDay,
  type AgendaItem,
  type AgendaState,
} from "@levkobe/c7one-dev";
import { occurrences } from "@levkobe/c7one-dev/progression";
import type { Claim, Deed } from "../data/data";
import { scheduleWindow } from "../rules/rules";
import { groupedBy, sum } from "./rowMath";

export interface ScheduledVisit extends AgendaItem {
  deed: Deed;
}

function deedDayKey(deedId: string, day: Date): string {
  return `${deedId}:${dayKeyOf(day)}`;
}

function visitState(isDone: boolean, day: Date, today: Date): AgendaState {
  if (isDone) return "done";
  return day < today ? "missed" : "due";
}

export function scheduledVisits(
  deeds: readonly Deed[],
  approvedClaims: readonly Claim[],
  now: Date,
): ScheduledVisit[] {
  const today = startOfDay(now);
  const window = {
    start: addDays(today, -scheduleWindow.daysBack),
    end: addDays(today, scheduleWindow.daysAhead + 1),
  };
  const claimsByDeedDay = groupedBy(approvedClaims, (claim) =>
    deedDayKey(claim.deedId, new Date(claim.at)),
  );
  const isDoneOn = (deed: Deed, day: Date) =>
    sum(
      (claimsByDeedDay.get(deedDayKey(deed.id, day)) ?? []).map(
        (claim) => claim.sign,
      ),
    ) > 0;
  return deeds.flatMap((deed) => {
    if (deed.kind !== "scheduled" || !deed.recurrence) return [];
    return occurrences(deed.recurrence, window).map((day) => ({
      deed,
      label: deed.name,
      date: day,
      state: visitState(isDoneOn(deed, day), day, today),
    }));
  });
}

export function claimTimeOn(day: Date, now: Date): string {
  return new Date(
    day.getFullYear(),
    day.getMonth(),
    day.getDate(),
    now.getHours(),
    now.getMinutes(),
    now.getSeconds(),
  ).toISOString();
}
