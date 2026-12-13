import type { Claim, Deed } from "../data/data";
import {
  claimPriceOf,
  currentPeriodStartOf,
  isPublic,
  ledgerAmountOf,
  rollBonusKey,
  rollBonusOf,
  targetIdOf,
  type EarnRecords,
} from "../derived/derived";
import { noCoins, type ClaimCause, type Price } from "../rules/rules";
import { now, type WriterOf } from "./writers";

export interface EarnTables {
  claims: WriterOf<"claims">;
  ledger: Pick<WriterOf<"ledger">, "insert">;
  reviews: Pick<WriterOf<"reviews">, "insert">;
  rolls: Pick<WriterOf<"rolls">, "insert">;
}

export type StepSign = 1 | -1;
export type Verdict = "approved" | "questioned" | "rejected";

export interface ReviewDetails {
  note?: string;
  at?: string;
  rollBonus?: Price;
}

function stepCauseOf(records: EarnRecords, memberId: string, deed: Deed, delta: StepSign): ClaimCause {
  const isRolledDeed = records.liveRoll(memberId)?.deedId === targetIdOf(deed);
  return delta > 0 && isRolledDeed ? "roll" : "step";
}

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
  else {
    const cause = stepCauseOf(records, memberId, deed, delta);
    tables.claims.insert({ memberId, deedId: targetIdOf(deed), sign: delta, cause, at });
  }
}

export function roll(
  tables: EarnTables,
  records: EarnRecords,
  memberId: string,
  candidateDeeds: readonly Deed[],
  randomFraction: () => number = Math.random,
  at = now(),
): Deed | undefined {
  const previousDeedId = records.newestRoll(memberId)?.deedId;
  const freshDeeds = candidateDeeds.filter((deed) => targetIdOf(deed) !== previousDeedId);
  const pool = freshDeeds.length > 0 ? freshDeeds : candidateDeeds;
  if (pool.length === 0) return undefined;
  const rolledDeed = pool[Math.floor(randomFraction() * pool.length)];
  tables.rolls.insert({ memberId, deedId: targetIdOf(rolledDeed), at });
  return rolledDeed;
}

export function skip(tables: EarnTables, memberId: string, deed: Deed, at = now()): void {
  tables.claims.insert({ memberId, deedId: targetIdOf(deed), sign: -1, cause: "skip", at });
}

export function unskip(tables: EarnTables, records: EarnRecords, memberId: string, deed: Deed, today = new Date()): void {
  if (deed.repeat === "never") return;
  const periodStart = currentPeriodStartOf(deed.repeat, today);
  for (const skipClaim of records.skipClaimsSince(memberId, targetIdOf(deed), periodStart)) tables.claims.remove(skipClaim.id);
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
  { note, at = now(), rollBonus = noCoins }: ReviewDetails = {},
): void {
  if (verdict !== "approved") {
    tables.reviews.insert({ requestId: reviewedClaim.id, verdict, note, at });
    return;
  }
  if (!isPublic(deed)) return;
  tables.ledger.insert({
    memberId: reviewedClaim.memberId,
    type: "earn",
    ...ledgerAmountOf(claimPriceOf(reviewedClaim, deed)),
    requestId: reviewedClaim.id,
    note: deed.name,
    at,
  });
  const bonus = rollBonusOf(reviewedClaim, rollBonus);
  if (bonus.count <= 0) return;
  tables.ledger.insert({
    memberId: reviewedClaim.memberId,
    type: "bonus",
    ...ledgerAmountOf(bonus),
    requestId: rollBonusKey(reviewedClaim.id),
    note: deed.name,
    at,
  });
}
