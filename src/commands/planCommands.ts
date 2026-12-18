import type { Deed } from "../data/data";
import { placementFor, writtenDeedOwnership, type DeedColumn } from "../derived/derived";
import { newDeedDefaults } from "../rules/rules";
import { settleDeedPayment } from "./publicationCommands";
import { now, type WriterOf } from "./writers";

type DeedWriter = Pick<WriterOf<"deeds">, "insert" | "update">;

export function createDeedIn(
  deeds: DeedWriter,
  memberId: string,
  name: string,
  column: DeedColumn,
  order: number,
  at = now(),
  today = new Date(),
): Deed {
  return deeds.insert({
    name,
    coin: "bronze",
    ...placementFor(column, today),
    ...newDeedDefaults,
    ...writtenDeedOwnership(memberId),
    order,
    archived: false,
    createdAt: at,
  });
}

export function placeDeed(deeds: DeedWriter, deed: Deed, column: DeedColumn, order: number, today = new Date()): void {
  deeds.update(deed.id, { ...placementFor(column, today), order });
}

export function addStep(deeds: DeedWriter, deed: Deed, step: string): void {
  if (deed.steps?.includes(step)) return;
  const steps = [...(deed.steps ?? []), step];
  deeds.update(deed.id, { steps });
  settleDeedPayment(deeds, { ...deed, steps }, deed);
}
