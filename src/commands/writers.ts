import type { TableWriter } from "@levkobe/c7one-dev/data";
import type { NewRowIn, RowIn, TableName } from "../data/data";

export type WriterOf<Name extends TableName> = TableWriter<
  RowIn<Name>,
  NewRowIn<Name>
>;

export function now(): string {
  return new Date().toISOString();
}
