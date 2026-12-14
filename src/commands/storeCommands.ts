import type { Deed } from "../data/data";
import { privateOwnership, storeFundingOf } from "../derived/derived";
import { newDeedDefaults } from "../rules/rules";
import { now, type WriterOf } from "./writers";

export function addFromStore(
  deeds: Pick<WriterOf<"deeds">, "insert">,
  memberId: string,
  storeDeed: Deed,
  order: number,
  at = now(),
): Deed {
  const { name, examples, categoryId, coin, list, repeat, estimate } = storeDeed;
  return deeds.insert({
    name,
    examples,
    categoryId,
    coin,
    list,
    repeat,
    ...newDeedDefaults,
    estimate,
    ...privateOwnership(memberId),
    origin: "store",
    ...storeFundingOf(storeDeed),
    order,
    archived: false,
    createdAt: at,
  });
}
