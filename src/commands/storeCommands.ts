import type { Deed } from "../data/data";
import { privateOwnership, storeContentOf, storeFundingOf } from "../derived/derived";
import { newDeedDefaults } from "../rules/rules";
import { now, type WriterOf } from "./writers";

export function addFromStore(
  deeds: Pick<WriterOf<"deeds">, "insert">,
  memberId: string,
  storeDeed: Deed,
  order: number,
  at = now(),
): Deed {
  return deeds.insert({
    ...storeContentOf(storeDeed),
    ...newDeedDefaults,
    ...privateOwnership(memberId),
    origin: "store",
    ...storeFundingOf(storeDeed),
    order,
    archived: false,
    createdAt: at,
  });
}
