import { periodWindow } from "@levkobe/c7one-dev/progression";
import type { Deed } from "../data/data";
import { periodOptions, type Period } from "../rules/rules";
import type { EarnRecords } from "./EarnRecords";
import { isRepeatingInPlan } from "./deedKind";

export type DeedStanding = "open" | "skipped" | "finished" | "hidden";

export interface StandingContext {
  memberId: string;
  records: EarnRecords;
  now: Date;
}

export function currentPeriodStartOf(period: Period, now: Date): Date {
  return periodWindow(period, now, periodOptions).start;
}

function repeatingStanding(deed: Deed, { memberId, records, now }: StandingContext): DeedStanding {
  if (deed.repeat === "never") return "open";
  const periodStart = currentPeriodStartOf(deed.repeat, now);
  if (records.netClaimed(memberId, deed.id, periodStart) >= 1) return "finished";
  return records.hasSkipped(memberId, deed.id, periodStart) ? "skipped" : "open";
}

export function standingOf(deed: Deed, context: StandingContext): DeedStanding {
  if (deed.archived) return "hidden";
  if (isRepeatingInPlan(deed)) return repeatingStanding(deed, context);
  return context.records.netClaimed(context.memberId, deed.id) > 0 ? "finished" : "open";
}
