import { periodWindow } from "@levkobe/c7one-dev/progression";
import type { Deed } from "../data/data";
import { periodOptions, type Period } from "../rules/rules";
import type { EarnRecords } from "./EarnRecords";
import { isRepeatingInPlan } from "./deedKind";
import { targetIdOf } from "./Publications";

export type DeedStanding = "open" | "skipped" | "finished" | "hidden";

export interface StandingContext {
  memberId: string;
  records: EarnRecords;
  hiddenIds: ReadonlySet<string>;
  now: Date;
}

export function currentPeriodStartOf(period: Period, now: Date): Date {
  return periodWindow(period, now, periodOptions).start;
}

function repeatingStanding(deed: Deed, deedId: string, { memberId, records, now }: StandingContext): DeedStanding {
  if (deed.repeat === "never") return "open";
  const periodStart = currentPeriodStartOf(deed.repeat, now);
  if (records.netClaimed(memberId, deedId, periodStart) >= 1) return "finished";
  return records.hasSkipped(memberId, deedId, periodStart) ? "skipped" : "open";
}

export function standingOf(deed: Deed, context: StandingContext): DeedStanding {
  const deedId = targetIdOf(deed);
  if (context.hiddenIds.has(deedId)) return "hidden";
  if (isRepeatingInPlan(deed)) return repeatingStanding(deed, deedId, context);
  return context.records.netClaimed(context.memberId, deedId) > 0 ? "finished" : "open";
}
