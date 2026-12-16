import type { Claim, Deed } from "../data/data";
import {
  claimPriceOf,
  isBankFunded,
  standingPeriodStartOf,
  ledgerAmountOf,
  rollBonusKey,
  rollBonusOf,
  type EarnRecords,
} from "../derived/derived";
import { noCoins, type ClaimCause, type Price } from "../rules/rules";
import { now, type WriterOf } from "./writers";

export interface EarnTables {
  claims: WriterOf<"claims">;
  ledger: Pick<WriterOf<"ledger">, "insert">;
  reviews: Pick<WriterOf<"reviews">, "insert">;
  rolls: Pick<WriterOf<"rolls">, "insert">;
  stepTicks: Pick<WriterOf<"stepTicks">, "insert" | "remove">;
}

export type StepSign = 1 | -1;
export type Verdict = "approved" | "questioned" | "rejected";

export interface ReviewDetails {
  note?: string;
  at?: string;
  rollBonus?: Price;
}

function stepCauseOf(records: EarnRecords, memberId: string, deed: Deed, delta: StepSign): ClaimCause {
  const isRolledDeed = records.liveRoll(memberId)?.deedId === deed.id;
  return delta > 0 && isRolledDeed ? "roll" : "step";
}

function untickEveryStepSince(tables: EarnTables, records: EarnRecords, memberId: string, deed: Deed, since: Date | undefined): void {
  for (const tick of records.stepTicksSince(memberId, deed.id, since)) tables.stepTicks.remove(tick.id);
}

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
  else {
    const cause = stepCauseOf(records, memberId, deed, delta);
    tables.claims.insert({ memberId, deedId: deed.id, sign: delta, cause, at });
  }
  const since = standingPeriodStartOf(deed, new Date(at));
  if (records.netClaimed(memberId, deed.id, since) + delta < 1) untickEveryStepSince(tables, records, memberId, deed, since);
}

function tickStep(tables: EarnTables, records: EarnRecords, memberId: string, deed: Deed, step: string, at: string): void {
  const since = standingPeriodStartOf(deed, new Date(at));
  tables.stepTicks.insert({ memberId, deedId: deed.id, step, at });
  const tickedSteps = records.tickedStepsSince(memberId, deed, since).add(step);
  const isEveryStepTicked = (deed.steps ?? []).every((eachStep) => tickedSteps.has(eachStep));
  if (isEveryStepTicked && !records.isFinishedSince(memberId, deed.id, since)) claim(tables, records, memberId, deed, 1, at);
}

function untickStep(tables: EarnTables, records: EarnRecords, memberId: string, deed: Deed, step: string, at: string): void {
  const since = standingPeriodStartOf(deed, new Date(at));
  if (!records.isFinishedSince(memberId, deed.id, since)) {
    for (const tick of records.stepTicksSince(memberId, deed.id, since)) {
      if (tick.step === step) tables.stepTicks.remove(tick.id);
    }
    return;
  }
  const isLastClaim = records.netClaimed(memberId, deed.id, since) === 1;
  claim(tables, records, memberId, deed, -1, at);
  if (!isLastClaim) return;
  for (const otherStep of deed.steps ?? []) {
    if (otherStep !== step) tables.stepTicks.insert({ memberId, deedId: deed.id, step: otherStep, at });
  }
}

export function setStepTicked(
  tables: EarnTables,
  records: EarnRecords,
  memberId: string,
  deed: Deed,
  step: string,
  isTicked: boolean,
  at = now(),
): void {
  if (isTicked) tickStep(tables, records, memberId, deed, step, at);
  else untickStep(tables, records, memberId, deed, step, at);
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
  const freshDeeds = candidateDeeds.filter((deed) => deed.id !== previousDeedId);
  const pool = freshDeeds.length > 0 ? freshDeeds : candidateDeeds;
  if (pool.length === 0) return undefined;
  const rolledDeed = pool[Math.floor(randomFraction() * pool.length)];
  tables.rolls.insert({ memberId, deedId: rolledDeed.id, at });
  return rolledDeed;
}

export function skip(tables: EarnTables, memberId: string, deed: Deed, at = now()): void {
  tables.claims.insert({ memberId, deedId: deed.id, sign: -1, cause: "skip", at });
}

export function unskip(tables: EarnTables, records: EarnRecords, memberId: string, deed: Deed, today = new Date()): void {
  const periodStart = standingPeriodStartOf(deed, today);
  for (const skipClaim of records.skipClaimsOf(memberId, deed.id, periodStart)) tables.claims.remove(skipClaim.id);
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
  if (!isBankFunded(deed)) return;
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
