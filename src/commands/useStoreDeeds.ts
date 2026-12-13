import { useMemo } from "react";
import { useRows } from "../data/data";
import { usePublications } from "./usePublications";

export function useStoreDeeds(memberId: string) {
  const deeds = useRows("deeds");
  const publications = usePublications();
  return useMemo(() => publications.storeDeedsOf(deeds, memberId), [publications, deeds, memberId]);
}
