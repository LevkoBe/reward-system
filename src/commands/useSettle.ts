import { useEffect, useRef } from "react";
import { useDataStatus, useRows, useTable } from "../data/data";
import { owedBonuses, type OwedBonus } from "../derived/derived";
import { settle } from "./progressCommands";
import { useEarnRecords } from "./useEarnRecords";

function bonusKeyOf(bonus: OwedBonus): string {
  return [bonus.memberId, bonus.achievementId ?? bonus.requestId, bonus.level].join("|");
}

export function useSettle(isSettling: boolean): void {
  const status = useDataStatus();
  const records = useEarnRecords();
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
    const owed = owedBonuses({ members, catalog, records, ledger }, new Date());
    const unwritten = owed.filter((bonus) => !writtenKeys.current.has(bonusKeyOf(bonus)));
    for (const bonus of unwritten) writtenKeys.current.add(bonusKeyOf(bonus));
    if (unwritten.length > 0) settle({ ledger: ledgerTable }, unwritten);
  }, [isSettling, status, records, members, categories, deeds, achievements, ledger, ledgerTable]);
}
