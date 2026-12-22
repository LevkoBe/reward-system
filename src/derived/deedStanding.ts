import type { Claim, Deed } from "../data/data";
import { repeatWindowOf, type DeedRepetition } from "./deedPeriods";
import { isDueOn } from "./duePeriods";
import type { EarnRecords } from "./EarnRecords";

export type DeedStanding = "open" | "skipped" | "missed" | "finished";

export interface StandingContext {
  memberId: string;
  records: EarnRecords;
  now: Date;
}

export function standingPeriodStartOf(deed: DeedRepetition, now: Date): Date | undefined {
  return repeatWindowOf(deed, now)?.start;
}

function standingSince(deed: Deed, since: Date | undefined, { memberId, records }: StandingContext): DeedStanding {
  if (records.isFinishedSince(memberId, deed.id, since)) return "finished";
  if (records.hasMissed(memberId, deed.id, since)) return "missed";
  return records.hasSkipped(memberId, deed.id, since) ? "skipped" : "open";
}

export function standingOf(deed: Deed, context: StandingContext): DeedStanding {
  return standingSince(deed, standingPeriodStartOf(deed, context.now), context);
}

export function deedsAtStake(deeds: readonly Deed[], context: StandingContext): Deed[] {
  return deeds.filter((deed) => isDueOn(deed, context.now) && standingOf(deed, context) === "open");
}

export function revocableMissClaimsThisPeriod(deed: Deed, { memberId, records, now }: StandingContext): Claim[] {
  return records.revocableMissClaimsOf(memberId, deed.id, standingPeriodStartOf(deed, now));
}
