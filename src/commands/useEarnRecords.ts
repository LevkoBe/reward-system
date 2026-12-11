import { useMemo } from "react";
import { useRows } from "../data/data";
import { claimsOnPublicDeeds, EarnRecords } from "../derived/derived";
import { usePublications } from "./usePublications";

export function useEarnRecords(): EarnRecords {
  const claims = useRows("claims");
  const ledger = useRows("ledger");
  const reviews = useRows("reviews");
  const rolls = useRows("rolls");
  const publications = usePublications();
  return useMemo(
    () =>
      new EarnRecords(
        claimsOnPublicDeeds(claims, publications),
        ledger,
        reviews,
        rolls,
      ),
    [claims, ledger, reviews, rolls, publications],
  );
}
