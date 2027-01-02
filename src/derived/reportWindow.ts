import { addDays, startOfDay } from "@levkobe/c7one-dev";
import { periodWindow, type TimeWindow } from "@levkobe/c7one-dev/progression";
import type { ReportPeriod } from "../rules/rules";

function windowOfLastDays(dayCount: number, now: Date): TimeWindow {
  const tomorrow = addDays(startOfDay(now), 1);
  return { start: addDays(tomorrow, -dayCount), end: tomorrow };
}

const windowByReportPeriod: Record<ReportPeriod, (now: Date) => TimeWindow> = {
  all: (now) => periodWindow("all", now),
  last30Days: (now) => windowOfLastDays(30, now),
  last7Days: (now) => windowOfLastDays(7, now),
};

export function reportWindow(period: ReportPeriod, now: Date): TimeWindow {
  return windowByReportPeriod[period](now);
}
