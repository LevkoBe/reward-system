import { describe, expect, it } from "vitest";
import type { Member } from "../../data/data";
import { rewardRow } from "../../commands/__tests__/memoryGroup";
import { isManagedBy, isOwnItemOf } from "../derived";

const mentor = { id: "mentor", role: "admin" } as Member;
const ann = { id: "ann", role: "player" } as Member;

describe("who manages a catalog item", () => {
  it("lets the admin manage every item, and a player only their own", () => {
    const publicReward = rewardRow({ stage: "public" });
    const annDraft = rewardRow({ stage: "private", ownerId: "ann" });
    expect(isManagedBy(publicReward, mentor)).toBe(true);
    expect(isManagedBy(publicReward, ann)).toBe(false);
    expect(isManagedBy(annDraft, ann)).toBe(true);
    expect(isManagedBy(annDraft, mentor)).toBe(true);
  });

  it("counts only public items as the admin's own, so bulk changes never reach a player's", () => {
    expect(isOwnItemOf(rewardRow({ stage: "public" }), mentor)).toBe(true);
    expect(isOwnItemOf(rewardRow({ stage: "private", ownerId: "ann" }), mentor)).toBe(false);
  });
});
