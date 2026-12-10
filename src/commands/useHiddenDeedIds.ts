import { useMemo } from "react";
import { useRows } from "../data/data";

export function useHiddenDeedIds(memberId: string): ReadonlySet<string> {
  const hiddenRows = useRows("hiddenDeeds");
  return useMemo(
    () => new Set(hiddenRows.filter((row) => row.memberId === memberId).map((row) => row.deedId)),
    [hiddenRows, memberId],
  );
}
