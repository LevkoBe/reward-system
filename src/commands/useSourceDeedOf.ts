import { useCallback, useMemo } from "react";
import { useRows, type Deed } from "../data/data";
import { rowById } from "../derived/derived";
import { usePublications } from "./usePublications";

export function useSourceDeedOf(): (storeEntry: Deed) => Deed | undefined {
  const publications = usePublications();
  const deeds = useRows("deeds");
  const deedById = useMemo(() => rowById(deeds), [deeds]);
  return useCallback(
    (storeEntry) => {
      const sourceId = publications.sourceIdOf(storeEntry);
      return sourceId === undefined ? undefined : deedById.get(sourceId);
    },
    [publications, deedById],
  );
}
