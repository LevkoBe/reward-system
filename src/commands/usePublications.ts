import { useMemo } from "react";
import { useRows } from "../data/data";
import { Publications } from "../derived/derived";

export function usePublications(): Publications {
  const publications = useRows("publications");
  return useMemo(() => new Publications(publications), [publications]);
}
