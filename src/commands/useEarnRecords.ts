import { useMemo } from "react";
import { useRows } from "../data/data";
import { earnRecordsOf, type EarnRecords } from "../derived/derived";
import { usePublications } from "./usePublications";

export function useEarnRecords(): EarnRecords {
  const claims = useRows("claims");
  const ledger = useRows("ledger");
  const reviews = useRows("reviews");
  const sponsorReviews = useRows("sponsorReviews");
  const rolls = useRows("rolls");
  const deeds = useRows("deeds");
  const publications = usePublications();
  return useMemo(
    () => earnRecordsOf({ claims, ledger, reviews, sponsorReviews, rolls, deeds, publications }),
    [claims, ledger, reviews, sponsorReviews, rolls, deeds, publications],
  );
}
