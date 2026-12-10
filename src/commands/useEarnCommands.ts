import { useMemo } from "react";
import { useRows, useTable, type Claim, type Deed } from "../data/data";
import { useEarnRecords } from "./useEarnRecords";
import {
  claim,
  recordClaim,
  justify,
  review,
  type StepSign,
  type Verdict,
} from "./earnCommands";

export function useEarnCommands() {
  const records = useEarnRecords();
  const deeds = useRows("deeds");
  const claims = useTable("claims");
  const ledger = useTable("ledger");
  const reviews = useTable("reviews");
  const tables = useMemo(
    () => ({ claims, ledger, reviews }),
    [claims, ledger, reviews],
  );
  const deedOf = (reviewedClaim: Claim) =>
    deeds.find((deed) => deed.id === reviewedClaim.deedId);

  return {
    claim: (memberId: string, deed: Deed, delta: StepSign, at?: string) =>
      claim(tables, records, memberId, deed, delta, at),
    skip: (memberId: string, deed: Deed) => recordClaim(tables, memberId, deed, -1),
    justify: (questionedClaim: Claim, note: string) =>
      justify(tables, questionedClaim, note),
    review: (reviewedClaim: Claim, verdict: Verdict, note?: string) => {
      const deed = deedOf(reviewedClaim);
      if (deed) review(tables, reviewedClaim, deed, verdict, note);
    },
  };
}
