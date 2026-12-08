import type { Deed, Idea, Review } from "../data/data";
import type { BacklogColumn, IdeaColumn } from "../rules/rules";
import { byOrder } from "./catalogOrder";
import { RequestLog } from "./RequestLog";

export type BacklogCard = Deed & { column: BacklogColumn };
export type IdeaCard = Idea & { column: IdeaColumn };

const ideaColumnByVerdict: Record<Review["verdict"], IdeaColumn> = {
  approved: "priced",
  rejected: "declined",
  questioned: "proposed",
};

export function backlogCards(deeds: readonly Deed[]): BacklogCard[] {
  return byOrder(deeds.filter((deed) => deed.kind === "backlog")).map(
    (deed) => ({
      ...deed,
      column: deed.boardColumn ?? "someday",
    }),
  );
}

export function ideaCards(
  ideas: readonly Idea[],
  reviews: readonly Review[],
): IdeaCard[] {
  const requests = new RequestLog([], reviews);
  return ideas.map((idea) => {
    const verdict = requests.latestReview(idea.id)?.verdict;
    return {
      ...idea,
      column: verdict ? ideaColumnByVerdict[verdict] : "proposed",
    };
  });
}
