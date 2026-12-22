import { addDays } from "@levkobe/c7one-dev";
import { cronWindow, periodWindow, type TimeWindow } from "@levkobe/c7one-dev/progression";
import type { Deed } from "../data/data";
import { periodOptions } from "../rules/rules";

export type DeedRepetition = Pick<Deed, "repeat" | "schedule">;

function customWindowOf(schedule: string | undefined, now: Date): TimeWindow {
  return (schedule === undefined ? undefined : cronWindow(schedule, now)) ?? periodWindow("all", now);
}

export function repeatWindowOf({ repeat, schedule }: DeedRepetition, now: Date): TimeWindow | undefined {
  if (repeat === "never") return undefined;
  if (repeat === "custom") return customWindowOf(schedule, now);
  return periodWindow(repeat, now, periodOptions);
}

export function lastDayOfWindow({ end }: TimeWindow): Date {
  return addDays(end, -1);
}
