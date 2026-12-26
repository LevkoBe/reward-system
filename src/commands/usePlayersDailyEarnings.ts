import { useMemo } from "react";
import type { TimeWindow } from "@levkobe/c7one-dev/progression";
import { useRows } from "../data/data";
import { dailyEarningsByMember, earningsByCompletion, highestEarnerFirst, type MemberDailyEarnings } from "../derived/derived";
import { useEarnRecords } from "./useEarnRecords";

export function usePlayersDailyEarnings(window: TimeWindow): MemberDailyEarnings[] {
  const records = useEarnRecords();
  const members = useRows("members");
  const ledger = useRows("ledger");
  const earningsByPlayer = useMemo(
    () =>
      new Map(
        members
          .filter((member) => member.role === "player")
          .map(({ id }) => [id, earningsByCompletion(id, ledger, records.completedAtByRequestId(id))]),
      ),
    [members, ledger, records],
  );
  return highestEarnerFirst(dailyEarningsByMember(earningsByPlayer, window, new Date()));
}
