import { periodWindow, sumInPeriod } from "@levkobe/c7one-dev/progression";
import type { Claim, Deed, LedgerEntry, Review, Roll, StepTick, Submission } from "../data/data";
import { multipliedPrice, periodOptions, type ClaimCause, type EarnMode, type Price } from "../rules/rules";
import { Batches } from "./Batches";
import { isCountedWithoutReview } from "./deedOwnership";
import { RequestLog } from "./RequestLog";
import { Purse } from "./Purse";
import { groupedBy, latestByAt, memberDeedKey, rowsAfter, rowsBefore, rowsSince, sum } from "./rowMath";
import { submissionLinesOf, type SubmissionLine } from "./submissionLines";

export type RequestState = "pending" | "questioned" | "rejected" | "approved";

export type DeedMetrics = {
  done: number;
  pending: number;
  completions: number;
};

function isStep(claim: Claim): boolean {
  return claim.cause === "step" || claim.cause === "roll";
}

export function isPaid(claim: Claim): boolean {
  return claim.cause !== "skip";
}

export type DeedPriceLookup = (deedId: string) => Price | undefined;

export class EarnRecords {
  private readonly requests: RequestLog;
  private readonly claimsByMemberDeedKey: Map<string, Claim[]>;
  private readonly stepTicksByMemberDeedKey: Map<string, StepTick[]>;
  private readonly batches: Batches;

  constructor(
    readonly claims: readonly Claim[],
    private readonly ledger: readonly LedgerEntry[],
    private readonly reviews: readonly Review[],
    private readonly rolls: readonly Roll[],
    private readonly sponsorIdByClaimId: ReadonlyMap<string, string> = new Map(),
    private readonly stepTicks: readonly StepTick[] = [],
    private readonly submissions: readonly Submission[] = [],
  ) {
    this.requests = new RequestLog(ledger, reviews);
    this.batches = new Batches(submissions, claims.filter((claim) => !sponsorIdByClaimId.has(claim.id)));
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

  claimState(claim: Claim): RequestState {
    if (!this.batches.includes(claim)) return this.requestState(claim.id);
    const submission = this.batches.submissionOf(claim);
    if (!submission) return "pending";
    return this.declineOf(claim) ? "rejected" : this.requestState(submission.id);
  }

  linesOf(submission: Submission, deedById: ReadonlyMap<string, Deed>, priceOfDeed: DeedPriceLookup): SubmissionLine[] {
    const declineOf = (claim: Claim) => this.declineOf(claim);
    return submissionLinesOf(this.paidClaimsOf(submission), { deedById, priceOfDeed, declineOf });
  }

  payableClaimsOf(submission: Submission): Claim[] {
    return this.paidClaimsOf(submission).filter((claim) => !this.declineOf(claim));
  }

  isOpen(claim: Claim): boolean {
    const state = this.claimState(claim);
    return state === "pending" || state === "questioned";
  }

  paidClaimsOf(submission: Submission): Claim[] {
    return this.batches.claimsOf(submission).filter(isPaid);
  }

  openSubmissions(memberId?: string): Submission[] {
    return this.batches.submissions.filter(
      (submission) =>
        this.requestState(submission.id) === "pending" && (memberId === undefined || submission.memberId === memberId),
    );
  }

  payoutOfClaims(claims: readonly Claim[], priceOfDeed: DeedPriceLookup): Purse {
    return this.netOf(claims, priceOfDeed).fairPayout();
  }

  private declineOf(batchedClaim: Claim): Review | undefined {
    const review = this.latestReview(batchedClaim.id);
    return review?.verdict === "rejected" ? review : undefined;
  }

  private netOf(claims: readonly Claim[], priceOfDeed: DeedPriceLookup): Purse {
    return Purse.of(
      claims.filter(isPaid).flatMap((claim) => {
        const price = priceOfDeed(claim.deedId);
        return price ? [multipliedPrice(price, claim.sign)] : [];
      }),
    );
  }

  payoutOf(submission: Submission, priceOfDeed: DeedPriceLookup): Purse {
    return this.payoutOfClaims(this.payableClaimsOf(submission), priceOfDeed);
  }

  unsubmittedClaims(memberId: string): Claim[] {
    return this.batches.unsubmittedClaims(memberId);
  }

  hasWorkToSubmit(memberId: string, missedDeeds: readonly Deed[]): boolean {
    return this.unsubmittedClaims(memberId).length > 0 || missedDeeds.length > 0;
  }

  lastUnsubmittedActivityAt(memberId: string, before: Date): string | undefined {
    const memberTicks = this.stepTicks.filter((tick) => tick.memberId === memberId);
    const ticks = rowsAfter(memberTicks, this.batches.lastSubmissionAt(memberId));
    return latestByAt(rowsBefore([...this.unsubmittedClaims(memberId), ...ticks], before))?.at;
  }

  asOf(moment: Date): EarnRecords {
    const afterMoment = new Date(moment.getTime() + 1);
    return new EarnRecords(
      rowsBefore(this.claims, afterMoment),
      this.ledger,
      this.reviews,
      rowsBefore(this.rolls, afterMoment),
      this.sponsorIdByClaimId,
      rowsBefore(this.stepTicks, afterMoment),
      rowsBefore(this.submissions, afterMoment),
    );
  }

  hasMissed(memberId: string, deedId: string, since?: Date): boolean {
    return this.claimsOfCause("miss", memberId, deedId, since).length > 0;
  }

  revocableMissClaimsOf(memberId: string, deedId: string, since?: Date): Claim[] {
    return this.claimsOfCause("miss", memberId, deedId, since).filter((claim) => this.isRevocable(claim));
  }

  openClaims(memberId?: string): Claim[] {
    return this.claims.filter(
      (claim) =>
        this.isOpen(claim) &&
        (memberId === undefined || claim.memberId === memberId),
    );
  }

  approvedSteps(memberId: string): Claim[] {
    return this.claimsInState("approved", memberId).filter(isStep);
  }

  skipsAndMisses(memberId: string): Claim[] {
    return this.claims.filter((claim) => claim.memberId === memberId && !isStep(claim) && this.isStanding(claim));
  }

  completedAtByRequestId(memberId: string): Map<string, string> {
    const claimEntries = this.approvedSteps(memberId).map((claim): [string, string] => [claim.id, claim.at]);
    const submissionEntries = this.batches.submissionsOf(memberId).map((submission): [string, string] => [submission.id, submission.at]);
    return new Map([...claimEntries, ...submissionEntries]);
  }

  claimsInState(state: RequestState, memberId?: string): Claim[] {
    return this.claims.filter(
      (claim) =>
        this.claimState(claim) === state &&
        (memberId === undefined || claim.memberId === memberId),
    );
  }

  newestPendingClaim(
    memberId: string,
    deedId: string,
    sign: number,
  ): Claim | undefined {
    const matching = this.claimsOfMemberDeed(memberId, deedId).filter(
      (claim) => this.isRevocable(claim) && isStep(claim) && claim.sign === sign,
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
    return this.claimsOfCause("skip", memberId, deedId, since);
  }

  hasSkipped(memberId: string, deedId: string, since?: Date): boolean {
    return this.skipClaimsOf(memberId, deedId, since).length > 0;
  }

  latestStepAtByDeedId(memberId: string): Map<string, string> {
    const latestStepAtByDeedId = new Map<string, string>();
    for (const claim of this.claims) {
      if (claim.memberId !== memberId || !isStep(claim) || this.claimState(claim) === "rejected") continue;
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
    const isUsed = roll !== undefined && this.claimsOfMemberDeed(memberId, roll.deedId).some(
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
    const claims = this.claimsOfMemberDeed(memberId, deed.id);
    const isUnreviewed = isCountedWithoutReview(deed);
    const isCounted = (claim: Claim) => this.claimState(claim) === "approved" || (isUnreviewed && this.isOpen(claim));
    const countedSteps = claims.filter((claim) => isStep(claim) && isCounted(claim));
    const open = isUnreviewed ? [] : claims.filter((claim) => isStep(claim) && this.isOpen(claim));
    const stepEvents = countedSteps.map((claim) => ({ at: claim.at, amount: claim.sign, key: deed.id }));
    return {
      done: sumInPeriod(stepEvents, periodWindow(mode, now, periodOptions)),
      pending: sum(open.map((claim) => claim.sign)),
      completions: sum(countedSteps.map((claim) => claim.sign)),
    };
  }

  pendingPurse(memberId: string, priceOfDeed: DeedPriceLookup): Purse {
    const openSponsoredClaims = this.openClaims(memberId).filter((claim) => !this.batches.includes(claim));
    return this.openSubmissions(memberId)
      .map((submission) => this.payoutOf(submission, priceOfDeed))
      .reduce((total, payout) => total.plus(payout), this.netOf(this.unsubmittedClaims(memberId), priceOfDeed))
      .plus(this.netOf(openSponsoredClaims, priceOfDeed));
  }

  private claimsOfCause(cause: ClaimCause, memberId: string, deedId: string, since?: Date): Claim[] {
    return this.standingClaimsOf(memberId, deedId, since).filter((claim) => claim.cause === cause);
  }

  private standingClaimsOf(memberId: string, deedId: string, since?: Date): Claim[] {
    return rowsSince(this.claimsOfMemberDeed(memberId, deedId), since).filter((claim) => this.isStanding(claim));
  }

  private isStanding(claim: Claim): boolean {
    return this.claimState(claim) !== "rejected";
  }

  private isRevocable(claim: Claim): boolean {
    if (this.batches.includes(claim)) return this.batches.submissionOf(claim) === undefined;
    return this.requestState(claim.id) === "pending";
  }

  private claimsOfMemberDeed(memberId: string, deedId: string): Claim[] {
    return this.claimsByMemberDeedKey.get(memberDeedKey(memberId, deedId)) ?? [];
  }
}
