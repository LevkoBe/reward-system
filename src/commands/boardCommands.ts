import type { Deed, Idea, Reward } from "../data/data";
import type { PlannedBacklogColumn, PromotedKind } from "../rules/rules";
import { now, type WriterOf } from "./writers";

export interface BacklogTables {
  deeds: Pick<WriterOf<"deeds">, "update">;
}

export interface IdeaTables {
  rewards: Pick<WriterOf<"rewards">, "insert">;
  reviews: Pick<WriterOf<"reviews">, "insert">;
}

export interface IdeaPrice {
  cost: number;
  oneOff: boolean;
  categoryId: string;
}

export function moveBacklogDeed(
  tables: BacklogTables,
  deed: Deed,
  toColumn: PlannedBacklogColumn,
): void {
  if (deed.kind === "backlog")
    tables.deeds.update(deed.id, { boardColumn: toColumn });
}

export function promote(
  tables: BacklogTables,
  deed: Deed,
  kind: PromotedKind,
): void {
  if (deed.kind === "backlog")
    tables.deeds.update(deed.id, { kind, boardColumn: undefined });
}

export function priceIdea(
  tables: IdeaTables,
  idea: Idea,
  price: IdeaPrice,
  order: number,
  at = now(),
): Reward {
  const reward = tables.rewards.insert({
    name: idea.name,
    ...price,
    order,
    archived: false,
  });
  tables.reviews.insert({ requestId: idea.id, verdict: "approved", at });
  return reward;
}

export function declineIdea(tables: IdeaTables, idea: Idea, at = now()): void {
  tables.reviews.insert({ requestId: idea.id, verdict: "rejected", at });
}
