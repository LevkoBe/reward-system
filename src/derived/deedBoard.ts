import { addDays, dayKeyOf } from "@levkobe/c7one-dev";
import type { Deed } from "../data/data";
import { periods, type Period } from "../rules/rules";
import { byOrder } from "./catalogOrder";
import { kindOf } from "./deedKind";
import type { DeedStanding } from "./deedStanding";
import { dueOnFor, periodDueBy } from "./duePeriods";

export type PlanColumn = "one-time" | `planned:${Period}` | `repeatable:${Period}`;
export const dayColumns = ["today", "tomorrow"] as const;
export type DayColumn = (typeof dayColumns)[number];
export type DeedColumn = PlanColumn | DayColumn;

export type DeedCard = Deed & { column: DeedColumn; standing: DeedStanding };

export function planColumnOf(deed: Deed, today: Date): PlanColumn {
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
  columnOfDeed: (deed: Deed) => DeedColumn | undefined,
): DeedCard[] {
  const cards = deeds.flatMap((deed) => {
    const column = columnOfDeed(deed);
    return column ? [{ ...deed, standing: standingOfDeed(deed), column }] : [];
  });
  return byOrder(cards);
}

type DeedPlacement = Pick<Deed, "repeat" | "dueOn" | "doOn">;

function planned(period: Period, today: Date): Partial<DeedPlacement> {
  return { repeat: "never", dueOn: dueOnFor(period, today) };
}

function repeating(period: Period): Partial<DeedPlacement> {
  return { repeat: period, dueOn: undefined };
}

const oneTime: Partial<DeedPlacement> = { repeat: "never", dueOn: undefined };

export function dayKeyOfColumn(column: DayColumn, today: Date): string {
  return dayKeyOf(column === "today" ? today : addDays(today, 1));
}

function placementByColumn(today: Date): Record<DeedColumn, Partial<DeedPlacement>> {
  return Object.fromEntries([
    ["one-time", oneTime],
    ...periods.map((period) => [`planned:${period}`, planned(period, today)]),
    ...periods.map((period) => [`repeatable:${period}`, repeating(period)]),
    ...dayColumns.map((column) => [column, { doOn: dayKeyOfColumn(column, today) }]),
  ]) as Record<DeedColumn, Partial<DeedPlacement>>;
}

export function placementFor(column: DeedColumn, today: Date): Partial<DeedPlacement> {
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
