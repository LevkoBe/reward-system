import { useMemo } from "react";
import { worksheetOf } from "../derived/derived";
import { useFundedDeeds } from "./useFundedDeeds";

export function useWorksheet(memberId: string) {
  const fundedDeeds = useFundedDeeds();
  return useMemo(() => worksheetOf(fundedDeeds, memberId), [fundedDeeds, memberId]);
}
