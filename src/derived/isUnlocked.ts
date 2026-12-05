import type { Reward } from "../data/data";

export function isUnlocked(reward: Reward): boolean {
  return reward.gateAchievementId === undefined;
}
