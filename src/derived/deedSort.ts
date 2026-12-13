import { copperValueOfPrice, type DeedSort } from "../rules/rules";
import type { DeedCard } from "./deedBoard";
import { deedPriceOf } from "./itemPrices";
import { targetIdOf } from "./Publications";

type CardComparator = (first: DeedCard, second: DeedCard) => number;

function newestFirst(firstTime: string | undefined, secondTime: string | undefined): number {
  return (secondTime ?? "").localeCompare(firstTime ?? "");
}

function comparatorBySort(latestStepAtByDeedId: ReadonlyMap<string, string>): Record<Exclude<DeedSort, "manual">, CardComparator> {
  const latestStepAtOf = (card: DeedCard) => latestStepAtByDeedId.get(targetIdOf(card));
  return {
    name: (first, second) => first.name.localeCompare(second.name),
    price: (first, second) => copperValueOfPrice(deedPriceOf(second)) - copperValueOfPrice(deedPriceOf(first)),
    newest: (first, second) => newestFirst(first.createdAt, second.createdAt),
    recentlyDone: (first, second) => newestFirst(latestStepAtOf(first), latestStepAtOf(second)),
  };
}

export function sortedCards(
  cards: readonly DeedCard[],
  sort: DeedSort,
  latestStepAtByDeedId: ReadonlyMap<string, string>,
): DeedCard[] {
  if (sort === "manual") return [...cards];
  return [...cards].sort(comparatorBySort(latestStepAtByDeedId)[sort]);
}
