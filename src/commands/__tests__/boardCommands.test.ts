import { describe, expect, it } from "vitest";
import type { Deed, Idea, Review, Reward } from "../../data/data";
import { ideaCards } from "../../derived/derived";
import { declineIdea, moveBacklogDeed, priceIdea, promote, type BacklogTables, type IdeaTables } from "../boardCommands";
import { deedRow, memoryTable } from "./memoryGroup";

function boardGroup(deeds: Deed[]) {
  const rewards: Reward[] = [];
  const reviews: Review[] = [];
  const tables = {
    deeds: memoryTable(deeds),
    rewards: memoryTable(rewards),
    reviews: memoryTable(reviews),
  } as unknown as BacklogTables & IdeaTables;
  return { tables, deeds, rewards, reviews };
}

const idea = { id: "idea-1", memberId: "ann", name: "Zoo trip", proposedPrice: 40 } as Idea;

describe("backlog", () => {
  it("promotes a backlog deed to the chosen kind and takes it off the board", () => {
    const group = boardGroup([deedRow({ kind: "backlog", boardColumn: "next" })]);
    promote(group.tables, group.deeds[0], "habit");
    expect(group.deeds[0]).toMatchObject({ kind: "habit", boardColumn: undefined });
  });

  it("moves a backlog deed between planning columns", () => {
    const group = boardGroup([deedRow({ kind: "backlog", boardColumn: "someday" })]);
    moveBacklogDeed(group.tables, group.deeds[0], "next");
    expect(group.deeds[0].boardColumn).toBe("next");
  });
});

describe("ideas", () => {
  it("pricing an idea creates a reward with the given cost and moves the idea to priced", () => {
    const group = boardGroup([]);
    priceIdea(group.tables, idea, { cost: 55, oneOff: true, categoryId: "fun" }, 3);
    expect(group.rewards).toEqual([
      expect.objectContaining({ name: "Zoo trip", cost: 55, oneOff: true, categoryId: "fun", order: 3, archived: false }),
    ]);
    expect(ideaCards([idea], group.reviews)[0].column).toBe("priced");
  });

  it("declining an idea moves it to declined and creates no reward", () => {
    const group = boardGroup([]);
    expect(ideaCards([idea], group.reviews)[0].column).toBe("proposed");
    declineIdea(group.tables, idea);
    expect(group.rewards).toEqual([]);
    expect(ideaCards([idea], group.reviews)[0].column).toBe("declined");
  });
});
