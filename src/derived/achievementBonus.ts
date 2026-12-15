import type { Achievement } from "../data/data";
import { priceOfShare, type Price } from "../rules/rules";
import { thresholdsOf } from "./MemberAchievements";

export function achievementBonusOf(achievement: Achievement, level: number): Price {
  const threshold = thresholdsOf(achievement)[level - 1] ?? 0;
  return priceOfShare(threshold, achievement.bonusRate);
}
