import type { Deed } from "../data/data";
import { deedPriceOf, stakeOf } from "./itemPrices";
import { isBankFunded } from "./deedOwnership";
import { deedsAtStake, standingOf, standingPeriodStartOf, tickedShareOf, type StandingContext } from "./deedStanding";
import { Purse } from "./Purse";
import { priceOfPortion, type Price } from "../rules/rules";

export interface PartialShare {
  deed: Deed;
  shareBefore: number;
  shareAfter: number;
}

export interface DayWork {
  missedDeeds: readonly Deed[];
  partialShares: readonly PartialShare[];
}

function partialSharePriceOf({ deed, shareBefore, shareAfter }: PartialShare): Price {
  return priceOfPortion(deedPriceOf(deed), shareBefore, shareAfter);
}

function unpaidShareOf(deed: Deed, context: StandingContext): PartialShare {
  const { memberId, records, now } = context;
  const shareBefore = records.paidShareSince(memberId, deed.id, standingPeriodStartOf(deed, now));
  return { deed, shareBefore, shareAfter: tickedShareOf(deed, context) };
}

function partialSharesOf(worksheet: readonly Deed[], context: StandingContext): PartialShare[] {
  const { memberId, records, now } = context;
  return worksheet
    .filter((deed) => deed.payer !== "nobody" && standingOf(deed, context) === "open")
    .filter((deed) => records.hasUnclaimedTick(memberId, deed.id, standingPeriodStartOf(deed, now)))
    .map((deed) => unpaidShareOf(deed, context))
    .filter((share) => partialSharePriceOf(share).count > 0);
}

export function dayWorkOf(worksheet: readonly Deed[], context: StandingContext): DayWork {
  return { missedDeeds: deedsAtStake(worksheet, context), partialShares: partialSharesOf(worksheet, context) };
}

export function bankFundedWorkOf({ missedDeeds, partialShares }: DayWork): DayWork {
  return { missedDeeds, partialShares: partialShares.filter(({ deed }) => isBankFunded(deed)) };
}

export function expectedPayOf(work: DayWork): Purse {
  const { missedDeeds, partialShares } = bankFundedWorkOf(work);
  return stakeOf(missedDeeds).plus(Purse.of(partialShares.map(partialSharePriceOf)));
}
