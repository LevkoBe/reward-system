import { dayKeyOf } from "@levkobe/c7one-dev";
import type { Deed } from "../data/data";
import { dayColumns, dayKeyOfColumn, type DayColumn } from "./deedBoard";
import { standingOf, standingSince, type StandingContext } from "./deedStanding";
import { dateOfDayKey } from "./dateOfDayKey";

function isStillOpenSince(deed: Deed, dayKey: string, context: StandingContext): boolean {
  return standingOf(deed, context) === "open" && standingSince(deed, dateOfDayKey(dayKey), context) === "open";
}

export function dayColumnOf(deed: Deed, context: StandingContext): DayColumn | undefined {
  const { doOn } = deed;
  if (doOn === undefined) return undefined;
  const scheduledColumn = dayColumns.find((column) => dayKeyOfColumn(column, context.now) === doOn);
  if (scheduledColumn) return scheduledColumn;
  return doOn < dayKeyOf(context.now) && isStillOpenSince(deed, doOn, context) ? "today" : undefined;
}
