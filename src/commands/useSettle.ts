import { useEffect, useRef } from "react";
import { useDataStatus, useRows, useTable } from "../data/data";
import { owedBonuses, type OwedEntry } from "../derived/derived";
import { settle } from "./progressCommands";
import { useEarnRecords } from "./useEarnRecords";
import { useOfferRecords } from "./useOfferRecords";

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
  const offers = useOfferRecords();
  const members = useRows("members");
  const categories = useRows("categories");
  const deeds = useRows("deeds");
  const achievements = useRows("achievements");
  const ledger = useRows("ledger");
  const ledgerTable = useTable("ledger");
  const writtenKeys = useRef(new Set<string>());

  useEffect(() => {
    if (!isSettling || status !== "ready") return;
    const catalog = { categories, deeds, achievements };
    const owed = [
      ...owedBonuses({ members, catalog, records, offers, ledger }, new Date()),
      ...offers.owedTransfers(),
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
    offers,
    members,
    categories,
    deeds,
    achievements,
    ledger,
    ledgerTable,
  ]);
}
