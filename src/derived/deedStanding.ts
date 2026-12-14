import { periodWindow } from "@levkobe/c7one-dev/progression";
import type { Deed } from "../data/data";
import { periodOptions, type Period } from "../rules/rules";
import type { EarnRecords } from "./EarnRecords";

export type DeedStanding = "open" | "skipped" | "finished";

export interface StandingContext {
  memberId: string;
  records: EarnRecords;
  now: Date;
}

function currentPeriodStartOf(period: Period, now: Date): Date {
  return periodWindow(period, now, periodOptions).start;
}

export function standingPeriodStartOf(deed: Pick<Deed, "repeat">, now: Date): Date | undefined {
  return deed.repeat === "never" ? undefined : currentPeriodStartOf(deed.repeat, now);
}

export function standingSince(deed: Deed, since: Date | undefined, { memberId, records }: StandingContext): DeedStanding {
  if (records.netClaimed(memberId, deed.id, since) >= 1) return "finished";
  return records.hasSkipped(memberId, deed.id, since) ? "skipped" : "open";
}

export function standingOf(deed: Deed, context: StandingContext): DeedStanding {
  return standingSince(deed, standingPeriodStartOf(deed, context.now), context);
}
