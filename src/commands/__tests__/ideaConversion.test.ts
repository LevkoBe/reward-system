import { describe, expect, it } from "vitest";
import type { Idea, Review, Reward } from "../../data/data";
import { convertIdeas } from "../ideaConversion";
import { memoryTable } from "./memoryGroup";

function ideaRow(id: string, proposedPrice?: number): Idea {
  return { id, memberId: "ann", name: `Idea ${id}`, proposedPrice } as Idea;
}

describe("converting a player's ideas", () => {
  it("turns each still-proposed idea into the player's own private reward, and clears every idea", () => {
    const ideas = [ideaRow("i1", 12), ideaRow("i2"), ideaRow("i3")];
    const reviews = [{ id: "r", requestId: "i3", verdict: "rejected", at: "2026-01-01" } as Review];
    const rewards: Reward[] = [];
    convertIdeas({ ideas: memoryTable(ideas), rewards: memoryTable(rewards) }, [...ideas], reviews, "fun", 10);
    expect(rewards.map((reward) => [reward.name, reward.cost, reward.ownerId, reward.stage, reward.order])).toEqual([
      ["Idea i1", 12, "ann", "private", 10],
      ["Idea i2", 0, "ann", "private", 11],
    ]);
    expect(ideas).toEqual([]);
  });
});
