import { useMemo } from "react";
import { useRows } from "../data/data";
import { OfferRecords } from "../derived/derived";

export function useOfferRecords(): OfferRecords {
  const offers = useRows("offers");
  const acceptances = useRows("acceptances");
  const ledger = useRows("ledger");
  const reviews = useRows("reviews");
  return useMemo(
    () => new OfferRecords(offers, acceptances, ledger, reviews),
    [offers, acceptances, ledger, reviews],
  );
}
