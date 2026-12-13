import { useRows, type Publication } from "../data/data";
import { Publications } from "../derived/derived";

const publicationsByRows = new WeakMap<readonly Publication[], Publications>();

export function usePublications(): Publications {
  const rows = useRows("publications");
  let publications = publicationsByRows.get(rows);
  if (!publications) {
    publications = new Publications(rows);
    publicationsByRows.set(rows, publications);
  }
  return publications;
}
