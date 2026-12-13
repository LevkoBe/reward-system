import type { Deed, HiddenDeed } from "../data/data";
import {
  isInBacklog,
  isPlacingColumn,
  kindOf,
  placementFor,
  privateOwnership,
  targetIdOf,
  type DeedColumn,
  type PlacingColumn,
} from "../derived/derived";
import type { BacklogQuadrant } from "../rules/rules";
import type { StepSign } from "./earnCommands";
import { saveDraft } from "./publicationCommands";
import { now, type WriterOf } from "./writers";

export interface PlanTables {
  deeds: Pick<WriterOf<"deeds">, "insert" | "update">;
  hiddenDeeds: Pick<WriterOf<"hiddenDeeds">, "insert" | "remove">;
}

export interface MoveEffects {
  unhides: boolean;
  hides: boolean;
  unskips: boolean;
  skips: boolean;
  claimStep?: StepSign;
  placesIn?: PlacingColumn;
}

function claimStepOfMove(from: DeedColumn, to: DeedColumn): StepSign | undefined {
  if (to === "finished" && from !== "finished") return 1;
  if (from === "finished" && to !== "finished" && to !== "hidden") return -1;
  return undefined;
}

export function effectsOfMove(from: DeedColumn, to: DeedColumn): MoveEffects {
  const leaves = (column: DeedColumn) => from === column && to !== column;
  const enters = (column: DeedColumn) => to === column && from !== column;
  return {
    unhides: leaves("hidden"),
    hides: enters("hidden"),
    unskips: leaves("skipped"),
    skips: enters("skipped"),
    claimStep: claimStepOfMove(from, to),
    placesIn: isPlacingColumn(to) ? to : undefined,
  };
}

export function createBacklogDeed(
  tables: PlanTables,
  memberId: string,
  name: string,
  quadrant: BacklogQuadrant,
  order: number,
  at = now(),
): Deed {
  return tables.deeds.insert({
    name,
    coin: "bronze",
    repeat: "never",
    list: quadrant,
    ...privateOwnership(memberId),
    order,
    archived: false,
    createdAt: at,
  });
}

export function planIfDecided(deeds: Pick<WriterOf<"deeds">, "update">, deed: Deed): void {
  if (isInBacklog(deed) && kindOf(deed) !== "one-time") deeds.update(deed.id, { list: "plan" });
}

export function placeDeed(
  tables: PlanTables,
  memberId: string,
  deed: Deed,
  column: PlacingColumn,
  order: number,
  today = new Date(),
): void {
  saveDraft(tables.deeds, deed, { ...placementFor(column, today), order }, memberId);
}

export function hideDeed(tables: PlanTables, memberId: string, deed: Deed): void {
  tables.hiddenDeeds.insert({ memberId, deedId: targetIdOf(deed) });
}

export function unhideDeed(tables: PlanTables, hiddenRows: readonly HiddenDeed[], memberId: string, deed: Deed): void {
  const deedId = targetIdOf(deed);
  for (const row of hiddenRows)
    if (row.memberId === memberId && row.deedId === deedId) tables.hiddenDeeds.remove(row.id);
}
