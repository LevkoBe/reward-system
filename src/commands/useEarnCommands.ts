import { useMemo } from "react";
import { useTable, type Deed, type Submission } from "../data/data";
import type { DeclinedLine } from "../derived/derived";
import { useEarnRecords } from "./useEarnRecords";
import { useFundedDeeds } from "./useFundedDeeds";
import { useBonusPriceByKind } from "./useBonusPriceByKind";
import {
  claim,
  miss,
  reviewSubmission,
  roll,
  setStepTicked,
  skip,
  submit,
  submitLastActiveDay,
  unmiss,
  unskip,
  type StepSign,
  type Verdict,
} from "./earnCommands";

export function useEarnCommands() {
  const records = useEarnRecords();
  const deeds = useFundedDeeds();
  const claims = useTable("claims");
  const ledger = useTable("ledger");
  const reviews = useTable("reviews");
  const rolls = useTable("rolls");
  const stepTicks = useTable("stepTicks");
  const submissions = useTable("submissions");
  const bonusPriceByKind = useBonusPriceByKind();
  const tables = useMemo(
    () => ({ claims, ledger, reviews, rolls, stepTicks, submissions }),
    [claims, ledger, reviews, rolls, stepTicks, submissions],
  );

  return {
    claim: (memberId: string, deed: Deed, delta: StepSign, at?: string) =>
      claim(tables, records, memberId, deed, delta, at),
    setStepTicked: (memberId: string, deed: Deed, step: string, isTicked: boolean) =>
      setStepTicked(tables, records, memberId, deed, step, isTicked),
    skip: (memberId: string, deed: Deed) => skip(tables, memberId, deed),
    unskip: (memberId: string, deed: Deed) => unskip(tables, records, memberId, deed),
    miss: (memberId: string, deed: Deed) => miss(tables, memberId, deed),
    unmiss: (memberId: string, deed: Deed) => unmiss(tables, records, memberId, deed),
    roll: (memberId: string, candidateDeeds: readonly Deed[]) =>
      roll(tables, records, memberId, candidateDeeds),
    submit: (memberId: string, missedDeeds: readonly Deed[]) => submit(tables, records, memberId, missedDeeds),
    submitLastActiveDay: (memberId: string, worksheet: readonly Deed[]) =>
      submitLastActiveDay(tables, records, memberId, worksheet),
    reviewSubmission: (submission: Submission, verdict: Verdict, declinedLines: readonly DeclinedLine[] = []) =>
      reviewSubmission(tables, records, submission, deeds, verdict, { bonusPriceByKind, declinedLines }),
  };
}
