import type { Deed } from "../data/data";
import {
  isInBacklog,
  isPlacingColumn,
  kindOf,
  placementFor,
  writtenDeedOwnership,
  type DeedColumn,
  type PlacingColumn,
} from "../derived/derived";
import { newDeedDefaults, type BacklogQuadrant } from "../rules/rules";
import type { StepSign } from "./earnCommands";
import { now, type WriterOf } from "./writers";

type DeedWriter = Pick<WriterOf<"deeds">, "insert" | "update">;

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
  deeds: DeedWriter,
  memberId: string,
  name: string,
  quadrant: BacklogQuadrant,
  order: number,
  at = now(),
): Deed {
  return deeds.insert({
    name,
    coin: "bronze",
    repeat: "never",
    list: quadrant,
    ...newDeedDefaults,
    ...writtenDeedOwnership(memberId),
    order,
    archived: false,
    createdAt: at,
  });
}

export function planIfDecided(deeds: Pick<WriterOf<"deeds">, "update">, deed: Deed): void {
  if (isInBacklog(deed) && kindOf(deed) !== "one-time") deeds.update(deed.id, { list: "plan" });
}

export function placeDeed(deeds: DeedWriter, deed: Deed, column: PlacingColumn, order: number, today = new Date()): void {
  deeds.update(deed.id, { ...placementFor(column, today), order });
}

export function hideDeed(deeds: DeedWriter, deed: Deed): void {
  deeds.update(deed.id, { archived: true });
}

export function unhideDeed(deeds: DeedWriter, deed: Deed): void {
  deeds.update(deed.id, { archived: false });
}
