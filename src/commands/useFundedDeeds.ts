import { useRows, type Deed } from "../data/data";
import type { Publications } from "../derived/derived";
import { usePublications } from "./usePublications";

interface FundedDeeds {
  publications: Publications;
  deeds: Deed[];
}

const fundedByRows = new WeakMap<readonly Deed[], FundedDeeds>();

export function useFundedDeeds(): Deed[] {
  const rows = useRows("deeds");
  const publications = usePublications();
  const cached = fundedByRows.get(rows);
  if (cached?.publications === publications) return cached.deeds;
  const deeds = publications.withApprovedFunding(rows);
  fundedByRows.set(rows, { publications, deeds });
  return deeds;
}
