import { copperValueOfPrice, type DeedSort } from "../rules/rules";
import { settledLast, type DeedCard } from "./deedBoard";
import { deedPriceOf } from "./itemPrices";
import { primaryTagOf } from "./tags";

type CardComparator = (first: DeedCard, second: DeedCard) => number;

function newestFirst(firstTime: string | undefined, secondTime: string | undefined): number {
  return (secondTime ?? "").localeCompare(firstTime ?? "");
}

function byPrimaryTagWithUntaggedLast(first: DeedCard, second: DeedCard): number {
  const firstTag = primaryTagOf(first);
  const secondTag = primaryTagOf(second);
  if (firstTag === undefined || secondTag === undefined) return Number(firstTag === undefined) - Number(secondTag === undefined);
  return firstTag.localeCompare(secondTag);
}

function comparatorBySort(latestStepAtByDeedId: ReadonlyMap<string, string>): Record<Exclude<DeedSort, "manual">, CardComparator> {
  const latestStepAtOf = (card: DeedCard) => latestStepAtByDeedId.get(card.id);
  return {
    name: (first, second) => first.name.localeCompare(second.name),
    price: (first, second) => copperValueOfPrice(deedPriceOf(second)) - copperValueOfPrice(deedPriceOf(first)),
    newest: (first, second) => newestFirst(first.createdAt, second.createdAt),
    recentlyDone: (first, second) => newestFirst(latestStepAtOf(first), latestStepAtOf(second)),
    tag: byPrimaryTagWithUntaggedLast,
  };
}

export function sortedCards(
  cards: readonly DeedCard[],
  sort: DeedSort,
  latestStepAtByDeedId: ReadonlyMap<string, string>,
): DeedCard[] {
  if (sort === "manual") return settledLast(cards);
  return settledLast([...cards].sort(comparatorBySort(latestStepAtByDeedId)[sort]));
}
