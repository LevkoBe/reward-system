import type { Deed, NewRowIn } from "../data/data";
import { deedOwnershipFor, draftDeedFieldsFor, placementFor, type DeedColumn } from "../derived/derived";
import { newDeedDefaults } from "../rules/rules";
import { settleDeedPayment } from "./publicationCommands";
import { now, type WriterOf } from "./writers";

type DeedWriter = Pick<WriterOf<"deeds">, "insert" | "update">;

export interface NewDeedTarget {
  column: DeedColumn;
  ownership: ReturnType<typeof deedOwnershipFor>;
  categoryId?: string;
}

export interface NewDeedContent {
  name: string;
  steps?: string[];
}

export function newDeedRow(
  content: NewDeedContent,
  { column, ownership, categoryId }: NewDeedTarget,
  order: number,
  at = now(),
  today = new Date(),
): NewRowIn<"deeds"> {
  return {
    ...content,
    categoryId,
    ...placementFor(column, today),
    ...newDeedDefaults,
    coin: "none",
    ...ownership,
    order,
    archived: false,
    createdAt: at,
  };
}

export function createDeedIn(
  deeds: DeedWriter,
  memberId: string,
  name: string,
  column: DeedColumn,
  order: number,
  at = now(),
  today = new Date(),
): Deed {
  return deeds.insert(newDeedRow({ name }, { column, ownership: draftDeedFieldsFor(memberId) }, order, at, today));
}

export function placeDeed(deeds: DeedWriter, deed: Deed, column: DeedColumn, order: number, today = new Date()): void {
  deeds.update(deed.id, { ...placementFor(column, today), order });
}

export function addSteps(deeds: DeedWriter, deed: Deed, addedSteps: readonly string[]): void {
  const steps = [...new Set([...(deed.steps ?? []), ...addedSteps])];
  if (steps.length === (deed.steps?.length ?? 0)) return;
  deeds.update(deed.id, { steps });
  settleDeedPayment(deeds, { ...deed, steps }, deed);
}
