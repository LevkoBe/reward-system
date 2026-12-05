import type { NewRowOfTable, RowOfTable } from "@levkobe/c7one-dev/data";
import type { schema } from "./schema";

type AppSchema = typeof schema;
export type TableName = keyof AppSchema & string;
export type RowIn<Name extends TableName> = RowOfTable<AppSchema, Name>;
export type NewRowIn<Name extends TableName> = NewRowOfTable<AppSchema, Name>;

export type Member = RowIn<"members">;
export type Profile = RowIn<"profiles">;
export type Settings = RowIn<"settings">;
