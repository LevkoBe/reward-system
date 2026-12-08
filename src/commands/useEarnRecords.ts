import { useMemo } from "react";
import { useRows } from "../data/data";
import { EarnRecords } from "../derived/derived";

export function useEarnRecords(): EarnRecords {
  const claims = useRows("claims");
  const ledger = useRows("ledger");
  const reviews = useRows("reviews");
  return useMemo(
    () => new EarnRecords(claims, ledger, reviews),
    [claims, ledger, reviews],
  );
}
