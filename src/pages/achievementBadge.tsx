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

export function achievementIcon(icon: string, className?: string) {
  return <DynamicIcon name={icon as IconName} className={className} />;
}
