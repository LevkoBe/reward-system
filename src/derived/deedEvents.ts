import type { ProgressEvent } from "@levkobe/c7one-dev/progression";
import type { Category, Claim, Deed } from "../data/data";
import { categoryChain } from "./categoryChain";

export interface EarnCatalog {
  categories: readonly Category[];
  deeds: readonly Deed[];
}

export function deedEvents(
  approvedClaims: readonly Claim[],
  { categories, deeds }: EarnCatalog,
): ProgressEvent[] {
  const deedById = new Map(deeds.map((deed) => [deed.id, deed]));
  return approvedClaims.map((claim) => ({
    at: claim.at,
    amount: claim.sign,
    key: claim.deedId,
    tags: categoryChain(deedById.get(claim.deedId)?.categoryId, categories),
  }));
}
