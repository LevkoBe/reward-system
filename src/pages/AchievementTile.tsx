import type { MilestoneProgress } from "@levkobe/c7one-dev/progression";
import { Actionable, BadgeTile, Body, Box, Modal } from "@levkobe/c7one-dev";
import type { Achievement } from "../data/data";
import { useI18n } from "../i18n/i18n";
import { AchievementInfo } from "./AchievementInfo";
import {
  achievementBadgeOf,
  achievementIcon,
  isUnlockable,
  stepsToGoOf,
  type AchievementBadge,
} from "./achievementBadge";

export function AchievementDetails({ badge }: { badge: AchievementBadge }) {
  const { t, tn } = useI18n();
  const { level } = badge.progress;
  return (
    <Box flow="column" className="gap-1">
      <Body className="font-heading">{badge.name}</Body>
      <Body muted>
        {t("achievement.level", { level, levels: badge.levels })}
      </Body>
      <Body muted>
        {isUnlockable(badge)
          ? tn("achievement.toGo", stepsToGoOf(badge))
          : t("achievement.topLevel")}
      </Body>
    </Box>
  );
}

export function AchievementTile({
  achievement,
  progress,
  memberId,
}: {
  achievement: Achievement;
  progress: MilestoneProgress;
  memberId: string;
}) {
  const badge = achievementBadgeOf(achievement, progress);
  const { level, nextAt } = progress;
  return (
    <Modal
      title={badge.name}
      trigger={
        <Actionable className="c7-round">
          <BadgeTile
            icon={achievementIcon(badge.icon)}
            label={badge.name}
            level={level}
            levels={badge.levels}
            progress={nextAt === null ? 1 : progress.progress}
            locked={level === 0}
          />
        </Actionable>
      }
    >
      <AchievementInfo achievement={achievement} progress={progress} memberId={memberId} />
    </Modal>
  );
}
