import { addDays, dayKeyOf } from "@levkobe/c7one-dev";
import { periodWindow } from "@levkobe/c7one-dev/progression";
import type { Deed } from "../data/data";
import { lastDayOfWindow, repeatWindowOf, type DeedRepetition } from "./deedPeriods";
import { duePeriods, periodOptions, type DuePeriod, type Period } from "../rules/rules";

function lastDayOf(period: Period, today: Date): Date {
  return lastDayOfWindow(periodWindow(period, today, periodOptions));
}

interface DueWindow {
  period: Period;
  daysAhead: number;
}

const dueWindowByDuePeriod: Record<DuePeriod, DueWindow> = {
  day: { period: "day", daysAhead: 0 },
  tomorrow: { period: "day", daysAhead: 1 },
  week: { period: "week", daysAhead: 0 },
  month: { period: "month", daysAhead: 0 },
  year: { period: "year", daysAhead: 0 },
};

export function dueOnFor(duePeriod: DuePeriod, today: Date): string {
  const { period, daysAhead } = dueWindowByDuePeriod[duePeriod];
  return dayKeyOf(lastDayOf(period, addDays(today, daysAhead)));
}

export function periodDueBy(dueOn: string, today: Date): DuePeriod {
  return duePeriods.find((duePeriod) => dueOn <= dueOnFor(duePeriod, today)) ?? "year";
}

export function isOverdue(dueOn: string, today: Date): boolean {
  return dueOn < dayKeyOf(today);
}

type DueDeed = DeedRepetition & Pick<Deed, "dueOn">;

function lastDayToDo(deed: DueDeed, today: Date): string | undefined {
  const repeatWindow = repeatWindowOf(deed, today);
  return repeatWindow === undefined ? deed.dueOn : dayKeyOf(lastDayOfWindow(repeatWindow));
}

export function isDueOn(deed: DueDeed, day: Date): boolean {
  return lastDayToDo(deed, day) === dayKeyOf(day);
}
