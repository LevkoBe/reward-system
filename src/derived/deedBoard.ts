import type { Deed } from "../data/data";
import { backlogQuadrants, periods, type BacklogQuadrant, type Period } from "../rules/rules";
import { isBacklogQuadrant, kindOf } from "./deedKind";
import type { DeedStanding } from "./deedStanding";
import { dueOnFor, periodDueBy } from "./duePeriods";

export type PlanColumn = "one-time" | `planned:${Period}` | `repeatable:${Period}`;
export type PlacingColumn = BacklogQuadrant | PlanColumn;
const settledColumns = ["finished", "skipped", "hidden"] as const;
type SettledColumn = (typeof settledColumns)[number];
export type DeedColumn = PlacingColumn | SettledColumn;

export type DeedCard = Deed & { column: DeedColumn; standing: DeedStanding };

function planColumnOf(deed: Deed, today: Date): PlanColumn {
  if (deed.repeat !== "never") return `repeatable:${deed.repeat}`;
  if (kindOf(deed) === "planned") return `planned:${periodDueBy(deed.dueOn!, today)}`;
  return "one-time";
}

export function isSettledColumn(column: string): column is SettledColumn {
  return (settledColumns as readonly string[]).includes(column);
}

function columnOf(deed: Deed, standing: DeedStanding, today: Date): DeedColumn {
  if (isSettledColumn(standing)) return standing;
  if (isBacklogQuadrant(deed.list)) return deed.list;
  return planColumnOf(deed, today);
}

const newestFirstColumns: readonly DeedColumn[] = backlogQuadrants;

function orderStepIn(column: DeedColumn): number {
  return newestFirstColumns.includes(column) ? -1 : 1;
}

function sortKeyOf(card: DeedCard): number {
  return card.order * orderStepIn(card.column);
}

function byColumnOrder(cards: readonly DeedCard[]): DeedCard[] {
  return [...cards].sort((first, second) => sortKeyOf(first) - sortKeyOf(second));
}

export function deedCards(deeds: readonly Deed[], standingOfDeed: (deed: Deed) => DeedStanding, today: Date): DeedCard[] {
  return byColumnOrder(
    deeds.map((deed) => {
      const standing = standingOfDeed(deed);
      return { ...deed, standing, column: columnOf(deed, standing, today) };
    }),
  );
}

type DeedPlacement = Pick<Deed, "list" | "repeat" | "dueOn">;

function planned(period: Period, today: Date): DeedPlacement {
  return { list: "plan", repeat: "never", dueOn: dueOnFor(period, today) };
}

function repeating(period: Period): DeedPlacement {
  return { list: "plan", repeat: period, dueOn: undefined };
}

const oneTime: DeedPlacement = { list: "plan", repeat: "never", dueOn: undefined };

function placementByColumn(today: Date): Record<PlacingColumn, Partial<DeedPlacement>> {
  return Object.fromEntries([
    ...backlogQuadrants.map((quadrant) => [quadrant, { list: quadrant, repeat: "never", dueOn: undefined }]),
    ["one-time", oneTime],
    ...periods.map((period) => [`planned:${period}`, planned(period, today)]),
    ...periods.map((period) => [`repeatable:${period}`, repeating(period)]),
  ]) as Record<PlacingColumn, Partial<DeedPlacement>>;
}

export function placementFor(column: PlacingColumn, today: Date): Partial<DeedPlacement> {
  return placementByColumn(today)[column];
}

export function isPlacingColumn(column: DeedColumn): column is PlacingColumn {
  return !isSettledColumn(column);
}

export function orderAtIndex(cards: readonly DeedCard[], column: DeedColumn, index: number, movedId: string): number {
  const others = cards.filter((card) => card.column === column && card.id !== movedId);
  const before = others[index - 1]?.order;
  const after = others[index]?.order;
  if (before !== undefined && after !== undefined) return (before + after) / 2;
  const step = orderStepIn(column);
  if (before !== undefined) return before + step;
  if (after !== undefined) return after - step;
  return 0;
}
