import type { Deed } from "../data/data";
import { placementFor, writtenDeedOwnership, type DeedColumn } from "../derived/derived";
import { newDeedDefaults } from "../rules/rules";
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
    repeat: "never",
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

export function unscheduleDeed(deeds: Pick<WriterOf<"deeds">, "update">, deed: Deed): void {
  deeds.update(deed.id, { doOn: undefined });
}
