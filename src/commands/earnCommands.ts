import { addDays, startOfDay } from "@levkobe/c7one-dev";
import type { Claim, Deed, Submission } from "../data/data";
import {
  bankPriceLookupOf,
  bankFundedWorkOf,
  dayWorkOf,
  standingPeriodStartOf,
  ledgerAmountOf,
  revocableMissClaimsThisPeriod,
  claimBonusKey,
  claimBonusKinds,
  earnsClaimBonus,
  rowById,
  type BonusPriceByKind,
  type DayWork,
  type DeclinedLine,
  type EarnRecords,
  type PartialShare,
} from "../derived/derived";
import { noCoins, type ClaimCause } from "../rules/rules";
import { now, type WriterOf } from "./writers";

export interface EarnTables {
  claims: WriterOf<"claims">;
  ledger: Pick<WriterOf<"ledger">, "insert">;
  reviews: Pick<WriterOf<"reviews">, "insert">;
  rolls: Pick<WriterOf<"rolls">, "insert">;
  stepTicks: Pick<WriterOf<"stepTicks">, "insert" | "remove">;
  submissions: Pick<WriterOf<"submissions">, "insert">;
}

export type StepSign = 1 | -1;
export type Verdict = "approved" | "questioned" | "rejected";

export interface ReviewDetails {
  note?: string;
  at?: string;
  bonusPriceByKind?: BonusPriceByKind;
  declinedLines?: readonly DeclinedLine[];
}

function stepCauseOf(records: EarnRecords, memberId: string, deed: Deed, delta: StepSign): ClaimCause {
  const isRolledDeed = records.liveRoll(memberId)?.deedId === deed.id;
  return delta > 0 && isRolledDeed ? "roll" : "step";
}

function untickEveryStepSince(tables: EarnTables, records: EarnRecords, memberId: string, deed: Deed, since: Date | undefined): void {
  for (const tick of records.stepTicksSince(memberId, deed.id, since)) tables.stepTicks.remove(tick.id);
}

function sharePaidBeforeCompletion(records: EarnRecords, memberId: string, deed: Deed, delta: StepSign, since: Date | undefined): number | undefined {
  const completionCount = records.netClaimed(memberId, deed.id, since);
  const isFirstCompletion = Math.min(completionCount, completionCount + delta) === 0;
  const paidShare = isFirstCompletion ? records.paidShareSince(memberId, deed.id, since) : 0;
  return paidShare > 0 ? paidShare : undefined;
}

export function claim(
  tables: EarnTables,
  records: EarnRecords,
  memberId: string,
  deed: Deed,
  delta: StepSign,
  at = now(),
): void {
  const since = standingPeriodStartOf(deed, new Date(at));
  const opposite = records.newestPendingClaim(memberId, deed.id, -delta);
  if (opposite) tables.claims.remove(opposite.id);
  else {
    const cause = stepCauseOf(records, memberId, deed, delta);
    const shareBefore = sharePaidBeforeCompletion(records, memberId, deed, delta, since);
    tables.claims.insert({ memberId, deedId: deed.id, sign: delta, cause, shareBefore, at });
  }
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

export function miss(tables: EarnTables, memberId: string, deed: Deed, at = now()): void {
  tables.claims.insert({ memberId, deedId: deed.id, sign: -1, cause: "miss", at });
}

function removeClaims(tables: EarnTables, claims: readonly Claim[]): void {
  for (const claim of claims) tables.claims.remove(claim.id);
}

export function unmiss(tables: EarnTables, records: EarnRecords, memberId: string, deed: Deed, today = new Date()): void {
  removeClaims(tables, revocableMissClaimsThisPeriod(deed, { memberId, records, now: today }));
}

export function unskip(tables: EarnTables, records: EarnRecords, memberId: string, deed: Deed, today = new Date()): void {
  removeClaims(tables, records.skipClaimsOf(memberId, deed.id, standingPeriodStartOf(deed, today)));
}

function claimPartialShare(tables: EarnTables, memberId: string, { deed, shareBefore, shareAfter }: PartialShare, at: string): void {
  tables.claims.insert({ memberId, deedId: deed.id, sign: 1, cause: "partial", shareBefore, shareAfter, at });
}

export function submit(tables: EarnTables, records: EarnRecords, memberId: string, work: DayWork, at = now()): void {
  for (const deed of work.missedDeeds) miss(tables, memberId, deed, at);
  for (const share of work.partialShares) claimPartialShare(tables, memberId, share, at);
  if (records.hasWorkToSubmit(memberId, bankFundedWorkOf(work))) tables.submissions.insert({ memberId, at });
}

function lastMomentOfDay(day: Date): Date {
  return new Date(addDays(startOfDay(day), 1).getTime() - 1);
}

export function submitLastActiveDay(
  tables: EarnTables,
  records: EarnRecords,
  memberId: string,
  worksheet: readonly Deed[],
  today = new Date(),
): void {
  const lastActiveAt = records.lastUnsubmittedActivityAt(memberId, startOfDay(today));
  if (lastActiveAt === undefined) return;
  const dayEnd = lastMomentOfDay(new Date(lastActiveAt));
  const work = dayWorkOf(worksheet, { memberId, records: records.asOf(dayEnd), now: dayEnd });
  submit(tables, records, memberId, work, dayEnd.toISOString());
}

const noBonuses: BonusPriceByKind = { roll: noCoins, star: noCoins };

function payClaimBonuses(tables: EarnTables, claims: readonly Claim[], deedById: ReadonlyMap<string, Deed>, bonusPriceByKind: BonusPriceByKind, at: string): void {
  for (const paidClaim of claims) {
    const deed = deedById.get(paidClaim.deedId);
    for (const kind of claimBonusKinds) {
      const bonus = bonusPriceByKind[kind];
      if (bonus.count <= 0 || !earnsClaimBonus(kind, paidClaim, deed)) continue;
      tables.ledger.insert({
        memberId: paidClaim.memberId,
        type: "bonus",
        ...ledgerAmountOf(bonus),
        requestId: claimBonusKey(kind, paidClaim.id),
        note: deed?.name,
        at,
      });
    }
  }
}

export function reviewSubmission(
  tables: EarnTables,
  records: EarnRecords,
  submission: Submission,
  deeds: readonly Deed[],
  verdict: Verdict,
  { note, at = now(), bonusPriceByKind = noBonuses, declinedLines = [] }: ReviewDetails = {},
): void {
  if (verdict === "approved") {
    declineLines(tables, declinedLines, at);
    const declinedIds = new Set(declinedLines.flatMap((line) => line.claims.map((claim) => claim.id)));
    const payableClaims = records.payableClaimsOf(submission).filter((claim) => !declinedIds.has(claim.id));
    for (const price of records.payoutOfClaims(payableClaims, bankPriceLookupOf(deeds)).prices()) {
      tables.ledger.insert({ memberId: submission.memberId, type: "earn", ...ledgerAmountOf(price), requestId: submission.id, at });
    }
    payClaimBonuses(tables, payableClaims, rowById(deeds), bonusPriceByKind, at);
  }
  tables.reviews.insert({ requestId: submission.id, verdict, note, at });
}

function declineLines(tables: EarnTables, declinedLines: readonly DeclinedLine[], at: string): void {
  for (const { claims, note } of declinedLines) {
    for (const declinedClaim of claims) tables.reviews.insert({ requestId: declinedClaim.id, verdict: "rejected", note, at });
  }
}
