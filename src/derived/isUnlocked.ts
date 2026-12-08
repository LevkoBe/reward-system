import type { Reward } from "../data/data";

export function isUnlocked(
  reward: Reward,
  levelOfAchievement: (achievementId: string) => number,
): boolean {
  if (reward.gateAchievementId === undefined) return true;
  return (
    levelOfAchievement(reward.gateAchievementId) >= (reward.gateLevel ?? 1)
  );
}
