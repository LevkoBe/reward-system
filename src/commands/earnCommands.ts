import type { Claim, Deed } from "../data/data";
import { isPublic, targetIdOf, type EarnRecords } from "../derived/derived";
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
  const opposite = records.newestPendingClaim(memberId, targetIdOf(deed), -delta);
  if (opposite) tables.claims.remove(opposite.id);
  else if (delta < 0 || records.hasRoomFor(deed)) {
    tables.claims.insert({ memberId, deedId: targetIdOf(deed), sign: delta, cause: "step", at });
  }
}

export function skip(tables: EarnTables, memberId: string, deed: Deed, at = now()): void {
  tables.claims.insert({ memberId, deedId: targetIdOf(deed), sign: -1, cause: "skip", at });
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
  if (verdict !== "approved") {
    tables.reviews.insert({ requestId: reviewedClaim.id, verdict, note, at });
    return;
  }
  if (!isPublic(deed)) return;
  tables.ledger.insert({
    memberId: reviewedClaim.memberId,
    type: "earn",
    amount: deed.bills * reviewedClaim.sign,
    requestId: reviewedClaim.id,
    note: deed.name,
    at,
  });
}
