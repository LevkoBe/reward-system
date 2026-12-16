import { useMemo } from "react";
import { useTable, type Claim, type Deed } from "../data/data";
import { useEarnRecords } from "./useEarnRecords";
import { useFundedDeeds } from "./useFundedDeeds";
import { useRollBonus } from "./useRollBonus";
import {
  claim,
  setStepTicked,
  skip,
  unskip,
  justify,
  review,
  roll,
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
  const rollBonus = useRollBonus();
  const tables = useMemo(
    () => ({ claims, ledger, reviews, rolls, stepTicks }),
    [claims, ledger, reviews, rolls, stepTicks],
  );
  const deedOf = (reviewedClaim: Claim) =>
    deeds.find((deed) => deed.id === reviewedClaim.deedId);

  return {
    claim: (memberId: string, deed: Deed, delta: StepSign, at?: string) =>
      claim(tables, records, memberId, deed, delta, at),
    setStepTicked: (memberId: string, deed: Deed, step: string, isTicked: boolean) =>
      setStepTicked(tables, records, memberId, deed, step, isTicked),
    skip: (memberId: string, deed: Deed) => skip(tables, memberId, deed),
    unskip: (memberId: string, deed: Deed) => unskip(tables, records, memberId, deed),
    roll: (memberId: string, candidateDeeds: readonly Deed[]) =>
      roll(tables, records, memberId, candidateDeeds),
    justify: (questionedClaim: Claim, note: string) =>
      justify(tables, questionedClaim, note),
    review: (reviewedClaim: Claim, verdict: Verdict, note?: string) => {
      const deed = deedOf(reviewedClaim);
      if (deed) review(tables, reviewedClaim, deed, verdict, { note, rollBonus });
    },
  };
}
