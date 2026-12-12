import { periodWindow } from "@levkobe/c7one-dev/progression";
import type { Deed } from "../data/data";
import { periodOptions } from "../rules/rules";
import type { EarnRecords } from "./EarnRecords";
import { isRepeatingInPlan } from "./deedKind";
import { targetIdOf } from "./Publications";
import { isSponsorshipUsedUp } from "./sponsorship";

export type DeedStanding = "open" | "skipped" | "finished" | "hidden";

export interface StandingContext {
  memberId: string;
  records: EarnRecords;
  hiddenIds: ReadonlySet<string>;
  now: Date;
}

function repeatingStanding(deed: Deed, deedId: string, { memberId, records, now }: StandingContext): DeedStanding {
  if (deed.repeat === "never") return "open";
  const periodStart = periodWindow(deed.repeat, now, periodOptions).start;
  if (records.netClaimed(memberId, deedId, periodStart) >= (deed.goal ?? 1)) return "finished";
  return records.hasSkipped(memberId, deedId, periodStart) ? "skipped" : "open";
}

function isSponsorshipUsedUpFor(deed: Deed, deedId: string, { memberId, records }: StandingContext): boolean {
  return isSponsorshipUsedUp(deed, memberId, {
    hasRoom: () => records.hasRoomFor(deed),
    hasRequested: () => records.netClaimed(memberId, deedId) > 0,
  });
}

export function standingOf(deed: Deed, context: StandingContext): DeedStanding {
  const deedId = targetIdOf(deed);
  if (context.hiddenIds.has(deedId) || isSponsorshipUsedUpFor(deed, deedId, context)) return "hidden";
  if (isRepeatingInPlan(deed)) return repeatingStanding(deed, deedId, context);
  return context.records.netClaimed(context.memberId, deedId) > 0 ? "finished" : "open";
}
