import { periodWindow, sumInPeriod } from "@levkobe/c7one-dev/progression";
import type { Claim, Deed, LedgerEntry, Review, Roll, StepTick } from "../data/data";
import { multipliedPrice, periodOptions, type EarnMode, type Price } from "../rules/rules";
import { isCountedWithoutReview } from "./deedOwnership";
import { RequestLog } from "./RequestLog";
import { Purse } from "./Purse";
import { groupedBy, latestByAt, memberDeedKey, rowsSince, sum } from "./rowMath";

export type RequestState = "pending" | "questioned" | "rejected" | "approved";

export type DeedMetrics = {
  done: number;
  pending: number;
  completions: number;
};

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
  private readonly claimsByMemberDeedKey: Map<string, Claim[]>;
  private readonly stepTicksByMemberDeedKey: Map<string, StepTick[]>;

  constructor(
    readonly claims: readonly Claim[],
    ledger: readonly LedgerEntry[],
    reviews: readonly Review[],
    private readonly rolls: readonly Roll[],
    private readonly sponsorIdByClaimId: ReadonlyMap<string, string> = new Map(),
    stepTicks: readonly StepTick[] = [],
  ) {
    this.requests = new RequestLog(ledger, reviews);
    this.claimsByMemberDeedKey = groupedBy(claims, (claim) => memberDeedKey(claim.memberId, claim.deedId));
    this.stepTicksByMemberDeedKey = groupedBy(stepTicks, (tick) => memberDeedKey(tick.memberId, tick.deedId));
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

  isFinishedSince(memberId: string, deedId: string, since?: Date): boolean {
    return this.netClaimed(memberId, deedId, since) >= 1;
  }

  stepTicksSince(memberId: string, deedId: string, since?: Date): StepTick[] {
    return rowsSince(this.stepTicksByMemberDeedKey.get(memberDeedKey(memberId, deedId)) ?? [], since);
  }

  tickedStepsSince(memberId: string, deed: Pick<Deed, "id" | "steps">, since?: Date): Set<string> {
    if (this.isFinishedSince(memberId, deed.id, since)) return new Set(deed.steps);
    return new Set(this.stepTicksSince(memberId, deed.id, since).map((tick) => tick.step));
  }

  skipClaimsOf(memberId: string, deedId: string, since?: Date): Claim[] {
    return this.standingClaimsOf(memberId, deedId, since).filter((claim) => claim.cause === "skip");
  }

  hasSkipped(memberId: string, deedId: string, since?: Date): boolean {
    return this.skipClaimsOf(memberId, deedId, since).length > 0;
  }

  latestStepAtByDeedId(memberId: string): Map<string, string> {
    const latestStepAtByDeedId = new Map<string, string>();
    for (const claim of this.claims) {
      if (claim.memberId !== memberId || !isStep(claim) || this.requestState(claim.id) === "rejected") continue;
      const latestAt = latestStepAtByDeedId.get(claim.deedId);
      if (latestAt === undefined || claim.at > latestAt) latestStepAtByDeedId.set(claim.deedId, claim.at);
    }
    return latestStepAtByDeedId;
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
    const claims = this.claimsOf(memberId, deed.id);
    const isUnreviewed = isCountedWithoutReview(deed);
    const isCounted = (claim: Claim) => this.requestState(claim.id) === "approved" || (isUnreviewed && this.isOpen(claim));
    const countedSteps = claims.filter((claim) => isStep(claim) && isCounted(claim));
    const open = isUnreviewed ? [] : claims.filter((claim) => this.isOpen(claim));
    const stepEvents = countedSteps.map((claim) => ({ at: claim.at, amount: claim.sign, key: deed.id }));
    return {
      done: sumInPeriod(stepEvents, periodWindow(mode, now, periodOptions)),
      pending: sum(open.map((claim) => claim.sign)),
      completions: sum(countedSteps.map((claim) => claim.sign)),
    };
  }

  pendingPurse(
    memberId: string,
    priceOfDeed: (deedId: string) => Price | undefined,
  ): Purse {
    return Purse.of(
      this.openClaims(memberId).flatMap((claim) => {
        const price = priceOfDeed(claim.deedId);
        return price ? [multipliedPrice(price, claim.sign)] : [];
      }),
    );
  }

  private standingClaimsOf(memberId: string, deedId: string, since?: Date): Claim[] {
    return rowsSince(this.claimsOf(memberId, deedId), since).filter((claim) => this.requestState(claim.id) !== "rejected");
  }

  private claimsOf(memberId: string, deedId: string): Claim[] {
    return this.claimsByMemberDeedKey.get(memberDeedKey(memberId, deedId)) ?? [];
  }
}
