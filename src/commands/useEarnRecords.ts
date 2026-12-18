import { useMemo } from "react";
import { useRows } from "../data/data";
import { earnRecordsOf, type EarnRecords } from "../derived/derived";
import { useFundedDeeds } from "./useFundedDeeds";

export function useEarnRecords(): EarnRecords {
  const claims = useRows("claims");
  const ledger = useRows("ledger");
  const reviews = useRows("reviews");
  const sponsorReviews = useRows("sponsorReviews");
  const rolls = useRows("rolls");
  const stepTicks = useRows("stepTicks");
  const submissions = useRows("submissions");
  const fundedDeeds = useFundedDeeds();
  return useMemo(
    () => earnRecordsOf({ claims, ledger, reviews, sponsorReviews, rolls, stepTicks, submissions, fundedDeeds }),
    [claims, ledger, reviews, sponsorReviews, rolls, stepTicks, submissions, fundedDeeds],
  );
}
