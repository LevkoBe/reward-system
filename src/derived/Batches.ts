import type { Claim, Submission } from "../data/data";
import { byAt, groupedBy, rowsAfter } from "./rowMath";

export class Batches {
  private readonly submissionsByMemberId: Map<string, Submission[]>;
  private readonly claimsByMemberId: Map<string, Claim[]>;
  private readonly batchedClaimIds: Set<string>;
  private readonly submissionByClaimId = new Map<string, Submission>();
  private readonly claimsBySubmissionId: Map<string, Claim[]>;

  constructor(
    readonly submissions: readonly Submission[],
    batchedClaims: readonly Claim[],
  ) {
    this.submissionsByMemberId = groupedBy([...submissions].sort(byAt), (submission) => submission.memberId);
    this.claimsByMemberId = groupedBy([...batchedClaims].sort(byAt), (claim) => claim.memberId);
    this.batchedClaimIds = new Set(batchedClaims.map((claim) => claim.id));
    for (const [memberId, memberClaims] of this.claimsByMemberId) {
      this.assignToSubmissions(memberClaims, this.submissionsOf(memberId));
    }
    this.claimsBySubmissionId = groupedBy(batchedClaims, (claim) => this.submissionByClaimId.get(claim.id)?.id);
  }

  includes(claim: Claim): boolean {
    return this.batchedClaimIds.has(claim.id);
  }

  submissionsOf(memberId: string): Submission[] {
    return this.submissionsByMemberId.get(memberId) ?? [];
  }

  submissionOf(claim: Claim): Submission | undefined {
    return this.submissionByClaimId.get(claim.id);
  }

  claimsOf(submission: Submission): Claim[] {
    return this.claimsBySubmissionId.get(submission.id) ?? [];
  }

  unsubmittedClaims(memberId: string): Claim[] {
    return rowsAfter(this.claimsByMemberId.get(memberId) ?? [], this.lastSubmissionAt(memberId));
  }

  lastSubmissionAt(memberId: string): string | undefined {
    const memberSubmissions = this.submissionsOf(memberId);
    return memberSubmissions[memberSubmissions.length - 1]?.at;
  }

  private assignToSubmissions(sortedClaims: readonly Claim[], sortedSubmissions: readonly Submission[]): void {
    let submissionIndex = 0;
    for (const claim of sortedClaims) {
      while (submissionIndex < sortedSubmissions.length && sortedSubmissions[submissionIndex].at < claim.at) submissionIndex++;
      const submission = sortedSubmissions[submissionIndex];
      if (!submission) return;
      this.submissionByClaimId.set(claim.id, submission);
    }
  }
}
