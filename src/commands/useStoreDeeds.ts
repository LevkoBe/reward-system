import { useMemo } from "react";
import { storeDeedsOf } from "../derived/derived";
import { useFundedDeeds } from "./useFundedDeeds";

export function useStoreDeeds() {
  const deeds = useFundedDeeds();
  return useMemo(() => storeDeedsOf(deeds), [deeds]);
}
