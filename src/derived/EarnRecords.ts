import type { Claim, Deed, LedgerEntry, Review } from "../data/data";
import { RequestLog } from "./RequestLog";
import { latestByAt, sum } from "./rowMath";

export type RequestState = "pending" | "questioned" | "rejected" | "approved";

export interface DeedMetrics {
  value: number;
  pending: number;
  goal?: number;
  completions: number;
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
    return this.claims.filter((claim) => this.isOpen(claim) && (memberId === undefined || claim.memberId === memberId));
  }

  claimsInState(state: RequestState, memberId?: string): Claim[] {
    return this.claims.filter(
      (claim) => this.requestState(claim.id) === state && (memberId === undefined || claim.memberId === memberId),
    );
  }

  newestPendingClaim(memberId: string, deedId: string, sign: number): Claim | undefined {
    const matching = this.claimsInState("pending", memberId).filter(
      (claim) => claim.deedId === deedId && claim.sign === sign,
    );
    return latestByAt(matching);
  }

  hasApproved(memberId: string, deedId: string): boolean {
    return this.claimsOf(memberId, deedId).some((claim) => this.requestState(claim.id) === "approved");
  }

  deedMetrics(deed: Deed, memberId: string): DeedMetrics {
    const claims = this.claimsOf(memberId, deed.id);
    const approved = claims.filter((claim) => this.requestState(claim.id) === "approved");
    const open = claims.filter((claim) => this.isOpen(claim));
    return {
      value: sum(approved.flatMap((claim) => this.requests.entriesOf(claim.id)).map((entry) => entry.amount)),
      pending: sum(open.map((claim) => claim.sign * deed.bills)),
      goal: deed.goal === undefined ? undefined : deed.goal * deed.bills,
      completions: sum(approved.map((claim) => claim.sign)),
    };
  }

  pendingAmount(memberId: string, billsOfDeed: (deedId: string) => number): number {
    return sum(this.openClaims(memberId).map((claim) => claim.sign * billsOfDeed(claim.deedId)));
  }

  private claimsOf(memberId: string, deedId: string): Claim[] {
    return this.claims.filter((claim) => claim.memberId === memberId && claim.deedId === deedId);
  }
}
