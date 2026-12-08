import { periodWindow, sumInPeriod } from "@levkobe/c7one-dev/progression";
import type { Claim, Deed, LedgerEntry, Review } from "../data/data";
import { periodOptions, type EarnMode } from "../rules/rules";
import { RequestLog } from "./RequestLog";
import { latestByAt, sum } from "./rowMath";

export type RequestState = "pending" | "questioned" | "rejected" | "approved";

export interface DeedMetrics {
  value: number;
  pending: number;
  goal?: number;
  completions: number;
}

function goalIn(deed: Deed, mode: EarnMode): number | undefined {
  if (deed.goal === undefined || (deed.goalPeriod ?? "all") !== mode)
    return undefined;
  return deed.goal * deed.bills;
}

export class EarnRecords {
  private readonly requests: RequestLog;

  constructor(
    readonly claims: readonly Claim[],
    ledger: readonly LedgerEntry[],
    reviews: readonly Review[],
  ) {
    this.requests = new RequestLog(ledger, reviews);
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
      (claim) => claim.deedId === deedId && claim.sign === sign,
    );
    return latestByAt(matching);
  }

  hasApproved(memberId: string, deedId: string): boolean {
    return this.claimsOf(memberId, deedId).some(
      (claim) => this.requestState(claim.id) === "approved",
    );
  }

  deedMetrics(
    deed: Deed,
    memberId: string,
    mode: EarnMode = "all",
    now: Date = new Date(),
  ): DeedMetrics {
    const claims = this.claimsOf(memberId, deed.id);
    const approved = claims.filter(
      (claim) => this.requestState(claim.id) === "approved",
    );
    const open = claims.filter((claim) => this.isOpen(claim));
    const approvals = approved.flatMap((claim) =>
      this.requests.entriesOf(claim.id),
    );
    const approvalEvents = approvals.map((entry) => ({
      at: entry.at,
      amount: entry.amount,
      key: deed.id,
    }));
    return {
      value: sumInPeriod(
        approvalEvents,
        periodWindow(mode, now, periodOptions),
      ),
      pending: sum(open.map((claim) => claim.sign * deed.bills)),
      goal: goalIn(deed, mode),
      completions: sum(approved.map((claim) => claim.sign)),
    };
  }

  pendingAmount(
    memberId: string,
    billsOfDeed: (deedId: string) => number,
  ): number {
    return sum(
      this.openClaims(memberId).map(
        (claim) => claim.sign * billsOfDeed(claim.deedId),
      ),
    );
  }

  private claimsOf(memberId: string, deedId: string): Claim[] {
    return this.claims.filter(
      (claim) => claim.memberId === memberId && claim.deedId === deedId,
    );
  }
}
