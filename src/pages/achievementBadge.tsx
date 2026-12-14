import { DynamicIcon, type IconName } from "lucide-react/dynamic";
import type { MilestoneProgress } from "@levkobe/c7one-dev/progression";
import type { Achievement } from "../data/data";

export interface AchievementBadge {
  achievementId: string;
  name: string;
  icon: string;
  levels: number;
  progress: MilestoneProgress;
}

export function achievementBadgeOf(
  achievement: Achievement,
  progress: MilestoneProgress,
): AchievementBadge {
  return {
    achievementId: achievement.id,
    name: achievement.name,
    icon: achievement.icon,
    levels: achievement.rule.levels.length,
    progress,
  };
}

type UnlockableBadge = AchievementBadge & { progress: { nextAt: number } };

export function isUnlockable(badge: AchievementBadge): badge is UnlockableBadge {
  return badge.progress.nextAt !== null;
}

export function stepsToGoOf(badge: UnlockableBadge): number {
  return badge.progress.nextAt - badge.progress.measure;
}

function isCloserToUnlocking(badge: UnlockableBadge, other: UnlockableBadge): boolean {
  if (badge.progress.progress !== other.progress.progress) return badge.progress.progress > other.progress.progress;
  return stepsToGoOf(badge) < stepsToGoOf(other);
}

export function closestToUnlocking(badges: readonly AchievementBadge[]): AchievementBadge | undefined {
  const unlockableBadges = badges.filter(isUnlockable);
  if (unlockableBadges.length === 0) return badges[0];
  return unlockableBadges.reduce((closest, badge) => (isCloserToUnlocking(badge, closest) ? badge : closest));
}

export function achievementIcon(icon: string, className?: string) {
  return <DynamicIcon name={icon as IconName} className={className} />;
}
