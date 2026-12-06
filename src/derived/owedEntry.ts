import type { NewRowIn } from "../data/data";

export type OwedEntry = Omit<NewRowIn<"ledger">, "at">;
