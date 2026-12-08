import {
  BadgeTile,
  Body,
  Box,
  HoverCard,
  type BadgeTileSize,
} from "@levkobe/c7one-dev";
import { useI18n } from "../i18n/i18n";
import { achievementIcon, type AchievementBadge } from "./achievementBadge";

export function AchievementDetails({ badge }: { badge: AchievementBadge }) {
  const { t, tn } = useI18n();
  const { level, nextAt, measure } = badge.progress;
  return (
    <Box flow="column" className="gap-1">
      <Body className="font-heading">{badge.name}</Body>
      <Body muted>
        {t("achievement.level", { level, levels: badge.levels })}
      </Body>
      <Body muted>
        {nextAt === null
          ? t("achievement.topLevel")
          : tn("achievement.toGo", nextAt - measure)}
      </Body>
    </Box>
  );
}

export function AchievementTile({
  badge,
  size = "md",
}: {
  badge: AchievementBadge;
  size?: BadgeTileSize;
}) {
  const { level, nextAt, progress } = badge.progress;
  return (
    <HoverCard
      trigger={
        <BadgeTile
          icon={achievementIcon(badge.icon)}
          label={badge.name}
          level={level}
          levels={badge.levels}
          progress={nextAt === null ? 1 : progress}
          locked={level === 0}
          size={size}
        />
      }
      content={<AchievementDetails badge={badge} />}
    />
  );
}
