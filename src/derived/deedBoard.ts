import type { Deed } from "../data/data";
import { duePeriods, periods, type DuePeriod, type Period } from "../rules/rules";
import { byOrder } from "./catalogOrder";
import { kindOf } from "./deedKind";
import type { DeedStanding } from "./deedStanding";
import { dueOnFor, periodDueBy } from "./duePeriods";

export type DeedColumn = "one-time" | `planned:${DuePeriod}` | `repeatable:${Period}`;

export type DeedCard = Deed & { column: DeedColumn; standing: DeedStanding };

export function deedColumnOf(deed: Deed, today: Date): DeedColumn {
  if (deed.repeat !== "never") return `repeatable:${deed.repeat}`;
  if (kindOf(deed) === "planned") return `planned:${periodDueBy(deed.dueOn!, today)}`;
  return "one-time";
}

export function isSettled(card: Pick<DeedCard, "standing">): boolean {
  return card.standing !== "open";
}

export function settledLast(cards: readonly DeedCard[]): DeedCard[] {
  return [...cards.filter((card) => !isSettled(card)), ...cards.filter(isSettled)];
}

export function deedCards(
  deeds: readonly Deed[],
  standingOfDeed: (deed: Deed) => DeedStanding,
  today: Date,
): DeedCard[] {
  return byOrder(deeds.map((deed) => ({ ...deed, standing: standingOfDeed(deed), column: deedColumnOf(deed, today) })));
}

type DeedPlacement = Pick<Deed, "repeat" | "dueOn">;

function planned(duePeriod: DuePeriod, today: Date): DeedPlacement {
  return { repeat: "never", dueOn: dueOnFor(duePeriod, today) };
}

function repeating(period: Period): DeedPlacement {
  return { repeat: period, dueOn: undefined };
}

const oneTime: DeedPlacement = { repeat: "never", dueOn: undefined };

function placementByColumn(today: Date): Record<DeedColumn, DeedPlacement> {
  return Object.fromEntries([
    ["one-time", oneTime],
    ...duePeriods.map((duePeriod) => [`planned:${duePeriod}`, planned(duePeriod, today)]),
    ...periods.map((period) => [`repeatable:${period}`, repeating(period)]),
  ]) as Record<DeedColumn, DeedPlacement>;
}

export function placementFor(column: DeedColumn, today: Date): DeedPlacement {
  return placementByColumn(today)[column];
}

export function orderAtIndex(cards: readonly DeedCard[], column: DeedColumn, index: number, movedId: string): number {
  const others = cards.filter((card) => card.column === column && card.id !== movedId);
  const before = others[index - 1]?.order;
  const after = others[index]?.order;
  if (before !== undefined && after !== undefined) return (before + after) / 2;
  if (before !== undefined) return before + 1;
  if (after !== undefined) return after - 1;
  return 0;
}
