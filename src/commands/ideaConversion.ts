import type { Idea, Review } from "../data/data";
import { privateOwnership } from "../derived/derived";
import type { WriterOf } from "./writers";

export interface IdeaTables {
  ideas: Pick<WriterOf<"ideas">, "remove">;
  rewards: Pick<WriterOf<"rewards">, "insert">;
}

function isStillProposed(idea: Idea, reviews: readonly Review[]): boolean {
  return !reviews.some((review) => review.requestId === idea.id);
}

export function convertIdeas(
  tables: IdeaTables,
  myIdeas: readonly Idea[],
  reviews: readonly Review[],
  categoryId: string,
  firstOrder: number,
): void {
  const proposed = myIdeas.filter((idea) => isStillProposed(idea, reviews));
  proposed.forEach((idea, index) =>
    tables.rewards.insert({
      name: idea.name,
      categoryId,
      cost: idea.proposedPrice ?? 0,
      coin: idea.coin ?? "bronze",
      ...privateOwnership(idea.memberId),
      order: firstOrder + index,
      archived: false,
    }),
  );
  for (const idea of myIdeas) tables.ideas.remove(idea.id);
}
