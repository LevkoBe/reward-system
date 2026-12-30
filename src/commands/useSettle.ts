import { useEffect, useRef } from "react";
import { useDataStatus, useRows, useTable } from "../data/data";
import { owedBonuses, owedSponsorPayments, type OwedEntry } from "../derived/derived";
import { settle } from "./progressCommands";
import { useEarnRecords } from "./useEarnRecords";
import { useFundedDeeds } from "./useFundedDeeds";
import { useGiftRecords } from "./useGiftRecords";
import { useSpendRecords } from "./useSpendRecords";

function entryKeyOf(entry: OwedEntry): string {
  return [
    entry.memberId,
    entry.achievementId ?? entry.requestId,
    entry.level,
  ].join("|");
}

export function useSettle(isSettling: boolean): void {
  const status = useDataStatus();
  const records = useEarnRecords();
  const spendRecords = useSpendRecords();
  const giftRecords = useGiftRecords();
  const members = useRows("members");
  const deeds = useFundedDeeds();
  const rewards = useRows("rewards");
  const achievements = useRows("achievements");
  const ledger = useRows("ledger");
  const ledgerTable = useTable("ledger");
  const writtenKeys = useRef(new Set<string>());
  const lastLedgerLength = useRef(0);

  useEffect(() => {
    if (!isSettling || status !== "ready") return;
    const hasLostEntries = ledger.length < lastLedgerLength.current;
    if (hasLostEntries) writtenKeys.current.clear();
    lastLedgerLength.current = ledger.length;
    const catalog = { deeds, achievements };
    const owed = [
      ...owedBonuses({ members, catalog, records, ledger }, new Date()),
      ...giftRecords.owedTransfers(),
      ...owedSponsorPayments({ earnRecords: records, spendRecords, deeds, rewards }),
      ...spendRecords.exchangeRecords.owedEntries(),
    ];
    const unwritten = owed.filter(
      (entry) => !writtenKeys.current.has(entryKeyOf(entry)),
    );
    for (const entry of unwritten) writtenKeys.current.add(entryKeyOf(entry));
    if (unwritten.length > 0) settle({ ledger: ledgerTable }, unwritten);
  }, [
    isSettling,
    status,
    records,
    spendRecords,
    giftRecords,
    members,
    deeds,
    rewards,
    achievements,
    ledger,
    ledgerTable,
  ]);
}
