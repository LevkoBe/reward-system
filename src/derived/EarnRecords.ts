import { periodWindow, sumInPeriod } from "@levkobe/c7one-dev/progression";
import type { Claim, Deed, LedgerEntry, Review, Roll } from "../data/data";
import { copperValueOf, periodOptions, type CoinKind, type EarnMode, type Price } from "../rules/rules";
import { copperValueOfEntry } from "./balance";
import { isWithinLimit } from "./limits";
import { targetIdOf } from "./Publications";
import { RequestLog } from "./RequestLog";
import { Purse } from "./Purse";
import { latestByAt, sum } from "./rowMath";

export type RequestState = "pending" | "questioned" | "rejected" | "approved";

export interface DeedMetrics {
  value: number;
  pending: number;
  pendingCount: number;
  goal?: number;
  completions: number;
}

function goalPeriodOf(deed: Deed): string {
  return deed.repeat === "never" ? "all" : deed.repeat;
}

function goalIn(deed: Deed, mode: EarnMode): number | undefined {
  if (deed.goal === undefined || goalPeriodOf(deed) !== mode)
    return undefined;
  return deed.goal * copperValueOf(deed.coin);
}

function isStep(claim: Claim): boolean {
  return claim.cause === "step" || claim.cause === "roll";
}

export function rollBonusKey(claimId: string): string {
  return `roll:${claimId}`;
}

export function rollBonusOf(claim: Claim, rollBonus: Price): Price {
  return claim.cause === "roll" ? rollBonus : { ...rollBonus, count: 0 };
}

export class EarnRecords {
  private readonly requests: RequestLog;

  constructor(
    readonly claims: readonly Claim[],
    ledger: readonly LedgerEntry[],
    reviews: readonly Review[],
    private readonly rolls: readonly Roll[],
    private readonly sponsorIdByClaimId: ReadonlyMap<string, string> = new Map(),
  ) {
    this.requests = new RequestLog(ledger, reviews);
  }

  sponsorIdOf(claimId: string): string | undefined {
    return this.sponsorIdByClaimId.get(claimId);
  }

  requestState(requestId: string): RequestState {
    if (this.requests.hasEntry(requestId)) return "approved";
    return this.latestReview(requestId)?.verdict ?? "pending";
  }

  latestReview(requestId: string): Review | undefined {
    return this.requests.latestReview(requestId);
  }

  isOpen(claim: Claim): boolean {
    const state = this.requestState(claim.id);
    return state === "pending" || state === "questioned";
  }

  openClaims(memberId?: string): Claim[] {
    return this.claims.filter(
      (claim) =>
        this.isOpen(claim) &&
        (memberId === undefined || claim.memberId === memberId),
    );
  }

  claimsInState(state: RequestState, memberId?: string): Claim[] {
    return this.claims.filter(
      (claim) =>
        this.requestState(claim.id) === state &&
        (memberId === undefined || claim.memberId === memberId),
    );
  }

  newestPendingClaim(
    memberId: string,
    deedId: string,
    sign: number,
  ): Claim | undefined {
    const matching = this.claimsInState("pending", memberId).filter(
      (claim) => isStep(claim) && claim.deedId === deedId && claim.sign === sign,
    );
    return latestByAt(matching);
  }

  netClaimed(memberId: string, deedId: string, since?: Date): number {
    return sum(this.standingClaimsOf(memberId, deedId, since).filter(isStep).map((claim) => claim.sign));
  }

  hasSkipped(memberId: string, deedId: string, since: Date): boolean {
    return this.standingClaimsOf(memberId, deedId, since).some((claim) => claim.cause === "skip");
  }

  hasRoomFor(deed: Deed): boolean {
    const claimed = this.claims.filter(
      (claim) =>
        isStep(claim) &&
        claim.deedId === targetIdOf(deed) &&
        this.requestState(claim.id) !== "rejected",
    );
    return isWithinLimit(deed, sum(claimed.map((claim) => claim.sign)));
  }

  newestRoll(memberId: string): Roll | undefined {
    return latestByAt(this.rolls.filter((roll) => roll.memberId === memberId));
  }

  liveRoll(memberId: string): Roll | undefined {
    const roll = this.newestRoll(memberId);
    const isUsed = roll !== undefined && this.claimsOf(memberId, roll.deedId).some(
      (claim) => claim.cause === "roll" && claim.at >= roll.at,
    );
    return isUsed ? undefined : roll;
  }

  payoutsOf(claim: Claim): LedgerEntry[] {
    return this.requests.entriesOf(claim.id);
  }

  deedMetrics(
    deed: Deed,
    memberId: string,
    mode: EarnMode = "all",
    now: Date = new Date(),
  ): DeedMetrics {
    const claims = this.claimsOf(memberId, targetIdOf(deed));
    const approved = claims.filter(
      (claim) => this.requestState(claim.id) === "approved",
    );
    const open = claims.filter((claim) => this.isOpen(claim));
    const approvalEvents = approved.flatMap((claim) =>
      this.payoutsOf(claim).map((entry) => ({
        at: claim.at,
        amount: copperValueOfEntry(entry),
        key: deed.id,
      })),
    );
    const pendingCount = sum(open.map((claim) => claim.sign));
    return {
      value: sumInPeriod(
        approvalEvents,
        periodWindow(mode, now, periodOptions),
      ),
      pending: pendingCount * copperValueOf(deed.coin),
      pendingCount,
      goal: goalIn(deed, mode),
      completions: sum(approved.filter(isStep).map((claim) => claim.sign)),
    };
  }

  pendingPurse(
    memberId: string,
    coinOfDeed: (deedId: string) => CoinKind | undefined,
  ): Purse {
    return Purse.of(
      this.openClaims(memberId).flatMap((claim) => {
        const coin = coinOfDeed(claim.deedId);
        return coin ? [{ count: claim.sign, coin }] : [];
      }),
    );
  }

  private standingClaimsOf(memberId: string, deedId: string, since?: Date): Claim[] {
    return this.claimsOf(memberId, deedId).filter(
      (claim) => this.requestState(claim.id) !== "rejected" && (since === undefined || new Date(claim.at) >= since),
    );
  }

  private claimsOf(memberId: string, deedId: string): Claim[] {
    return this.claims.filter(
      (claim) => claim.memberId === memberId && claim.deedId === deedId,
    );
  }
}
