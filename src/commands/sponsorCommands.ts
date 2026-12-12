import type { SponsorVerdict } from "../rules/rules";
import { now, type WriterOf } from "./writers";

export interface SponsorTables {
  sponsorReviews: Pick<WriterOf<"sponsorReviews">, "insert">;
}

export function reviewAsSponsor(
  tables: SponsorTables,
  sponsorId: string,
  requestId: string,
  verdict: SponsorVerdict,
  at = now(),
): void {
  tables.sponsorReviews.insert({ memberId: sponsorId, requestId, verdict, at });
}
