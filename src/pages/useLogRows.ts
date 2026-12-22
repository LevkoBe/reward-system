import { useMemo } from "react";
import { useEarnRecords, useFundedDeeds } from "../commands/commands";
import { useRows } from "../data/data";
import { bankPriceLookupOf, logRowsOf, type LogRow } from "../derived/derived";

export function useLogRows(): LogRow[] {
  const ledger = useRows("ledger");
  const itemEdits = useRows("itemEdits");
  const submissions = useRows("submissions");
  const deeds = useFundedDeeds();
  const earnRecords = useEarnRecords();
  return useMemo(
    () => logRowsOf({ ledger, itemEdits, submissions, deeds, earnRecords, priceOfDeed: bankPriceLookupOf(deeds) }),
    [ledger, itemEdits, submissions, deeds, earnRecords],
  );
}
