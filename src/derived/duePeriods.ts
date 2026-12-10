import { addDays, dayKeyOf } from "@levkobe/c7one-dev";
import { periodWindow } from "@levkobe/c7one-dev/progression";
import { periodOptions, periods, type Period } from "../rules/rules";

function lastDayOf(period: Period, today: Date): Date {
  return addDays(periodWindow(period, today, periodOptions).end, -1);
}

export function dueOnFor(period: Period, today: Date): string {
  return dayKeyOf(lastDayOf(period, today));
}

export function periodDueBy(dueOn: string, today: Date): Period {
  return periods.find((period) => dueOn <= dueOnFor(period, today)) ?? "year";
}

export function isOverdue(dueOn: string, today: Date): boolean {
  return dueOn < dayKeyOf(today);
}
