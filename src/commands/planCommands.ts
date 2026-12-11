import type { Deed, HiddenDeed } from "../data/data";
import { isPlacingColumn, placementFor, privateOwnership, targetIdOf, type DeedColumn, type PlacingColumn } from "../derived/derived";
import type { BacklogQuadrant } from "../rules/rules";
import type { StepSign } from "./earnCommands";
import { saveDraft } from "./publicationCommands";
import type { WriterOf } from "./writers";

export interface PlanTables {
  deeds: Pick<WriterOf<"deeds">, "insert" | "update">;
  hiddenDeeds: Pick<WriterOf<"hiddenDeeds">, "insert" | "remove">;
}

export interface MoveEffects {
  unhides: boolean;
  hides: boolean;
  claimStep?: StepSign;
  placesIn?: PlacingColumn;
}

function claimStepOfMove(from: DeedColumn, to: DeedColumn): StepSign | undefined {
  if (to === "finished" && from !== "finished") return 1;
  if (from === "finished" && to !== "finished" && to !== "hidden") return -1;
  return undefined;
}

export function effectsOfMove(from: DeedColumn, to: DeedColumn): MoveEffects {
  return {
    unhides: from === "hidden" && to !== "hidden",
    hides: to === "hidden" && from !== "hidden",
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
): Deed {
  return tables.deeds.insert({
    name,
    coin: "bronze",
    repeat: "never",
    list: quadrant,
    ...privateOwnership(memberId),
    order,
    archived: false,
  });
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
