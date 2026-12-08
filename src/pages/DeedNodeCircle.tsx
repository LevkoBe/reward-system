import { Badge, Box, HoverCard, ProgressRing } from "@levkobe/c7one-dev";
import type { TreeNodeProps } from "@levkobe/c7one-dev/graph";
import type { CatalogLeaf } from "../derived/derived";
import { useI18n } from "../i18n/i18n";
import { achievementIcon, type AchievementBadge } from "./achievementBadge";
import { AchievementDetails } from "./AchievementTile";
import { TitledCircle } from "./titledTreeNodes";

export type DeedLeaf = CatalogLeaf & {
  level: number;
  badges: AchievementBadge[];
};

function BadgeMarker({ badge }: { badge: AchievementBadge }) {
  const { nextAt, progress } = badge.progress;
  return (
    <HoverCard
      trigger={
        <ProgressRing
          value={nextAt === null ? 1 : progress}
          max={1}
          width={6}
          height={6}
          className="rounded-full bg-bg-elevated"
        >
          {achievementIcon(badge.icon, "size-3 text-accent")}
        </ProgressRing>
      }
      content={<AchievementDetails badge={badge} />}
    />
  );
}

function DeedNodeFooter({ leaf }: { leaf: DeedLeaf }) {
  const { t } = useI18n();
  return (
    <Box
      flow="row"
      className="absolute left-1/2 top-full -translate-x-1/2 -translate-y-1/2 items-center gap-1"
    >
      <Badge variant="neutral" className="tabular-nums">
        {t("earn.level", { level: leaf.level })}
      </Badge>
      {leaf.badges.map((badge) => (
        <BadgeMarker key={badge.achievementId} badge={badge} />
      ))}
    </Box>
  );
}

export function DeedNodeCircle(props: TreeNodeProps<DeedLeaf>) {
  return (
    <>
      <TitledCircle {...props} />
      {!props.isBranch && <DeedNodeFooter leaf={props.item as DeedLeaf} />}
    </>
  );
}
