import { addDays } from "@levkobe/c7one-dev";
import { cronWindow, periodWindow, type TimeWindow } from "@levkobe/c7one-dev/progression";
import type { Deed } from "../data/data";
import { periodOptions, type Period, type RepeatingKind } from "../rules/rules";

export type DeedRepetition = Pick<Deed, "repeat" | "schedule">;

const scheduleByPeriod: Record<Period, string> = {
  day: "0 0 * * *",
  week: `0 0 * * ${periodOptions.weekStartsOn ?? 1}`,
  month: "0 0 1 * *",
  year: "0 0 1 1 *",
};

function scheduleOf(repeat: RepeatingKind, schedule: string | undefined): string | undefined {
  return repeat === "custom" ? schedule : scheduleByPeriod[repeat];
}

export function repeatWindowOf({ repeat, schedule }: DeedRepetition, now: Date): TimeWindow | undefined {
  if (repeat === "never") return undefined;
  const repeatSchedule = scheduleOf(repeat, schedule);
  return (repeatSchedule === undefined ? undefined : cronWindow(repeatSchedule, now)) ?? periodWindow("all", now);
}

export function lastDayOfWindow({ end }: TimeWindow): Date {
  return addDays(end, -1);
}
