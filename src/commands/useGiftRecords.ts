import { useMemo } from "react";
import { useRows } from "../data/data";
import { GiftRecords } from "../derived/derived";

export function useGiftRecords(): GiftRecords {
  const gifts = useRows("gifts");
  const giftAnswers = useRows("giftAnswers");
  const ledger = useRows("ledger");
  return useMemo(() => new GiftRecords(gifts, giftAnswers, ledger), [gifts, giftAnswers, ledger]);
}
