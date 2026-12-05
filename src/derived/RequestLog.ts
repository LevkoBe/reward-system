import type { LedgerEntry, Review } from "../data/data";
import { groupedBy, latestByAt } from "./rowMath";

export class RequestLog {
  private readonly entriesByRequest: Map<string, LedgerEntry[]>;
  private readonly reviewsByRequest: Map<string, Review[]>;

  constructor(
    readonly ledger: readonly LedgerEntry[],
    reviews: readonly Review[],
  ) {
    this.entriesByRequest = groupedBy(ledger, (entry) => entry.requestId);
    this.reviewsByRequest = groupedBy(reviews, (review) => review.requestId);
  }

  entriesOf(requestId: string): LedgerEntry[] {
    return this.entriesByRequest.get(requestId) ?? [];
  }

  hasEntry(requestId: string): boolean {
    return this.entriesByRequest.has(requestId);
  }

  latestReview(requestId: string): Review | undefined {
    return latestByAt(this.reviewsByRequest.get(requestId) ?? []);
  }
}
