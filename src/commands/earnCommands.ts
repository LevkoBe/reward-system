import type { Claim, Deed } from "../data/data";
import type { EarnRecords } from "../derived/derived";
import { now, type WriterOf } from "./writers";

export interface EarnTables {
  claims: WriterOf<"claims">;
  ledger: Pick<WriterOf<"ledger">, "insert">;
  reviews: Pick<WriterOf<"reviews">, "insert">;
}

export type StepSign = 1 | -1;
export type Verdict = "approved" | "questioned" | "rejected";

export function claim(
  tables: EarnTables,
  records: EarnRecords,
  memberId: string,
  deed: Deed,
  delta: StepSign,
  at = now(),
): void {
  const opposite = records.newestPendingClaim(memberId, deed.id, -delta);
  if (opposite) tables.claims.remove(opposite.id);
  else tables.claims.insert({ memberId, deedId: deed.id, sign: delta, at });
}

export function justify(
  tables: EarnTables,
  questionedClaim: Claim,
  note: string,
): void {
  tables.claims.update(questionedClaim.id, { note });
}

export function review(
  tables: EarnTables,
  reviewedClaim: Claim,
  deed: Deed,
  verdict: Verdict,
  note?: string,
  at = now(),
): void {
  if (verdict === "approved") {
    tables.ledger.insert({
      memberId: reviewedClaim.memberId,
      type: "earn",
      amount: deed.bills * reviewedClaim.sign,
      requestId: reviewedClaim.id,
      at,
    });
  } else {
    tables.reviews.insert({ requestId: reviewedClaim.id, verdict, note, at });
  }
}
