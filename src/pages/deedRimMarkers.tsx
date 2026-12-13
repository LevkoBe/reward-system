import { Dices } from "lucide-react";
import { HoverCard, ProgressRing } from "@levkobe/c7one-dev";
import { TreeNodeRimBadge, type TreeLeaf } from "@levkobe/c7one-dev/graph";
import type { CatalogLeaf, ItemStatus } from "../derived/derived";
import { useI18n } from "../i18n/i18n";
import type { Price } from "../rules/rules";
import { achievementIcon, type AchievementBadge } from "./achievementBadge";
import { AchievementDetails } from "./AchievementTile";
import { IconRimBadge } from "./IconRimBadge";
import { examplesRimMarkers } from "./ItemExamples";
import { PriceRimMarker } from "./PriceRimMarker";

export type DeedLeaf = CatalogLeaf & {
  price: Price;
  status: ItemStatus;
  level: number;
  badges: AchievementBadge[];
  isFinished: boolean;
  isRolled: boolean;
  examples?: readonly string[];
};

function AchievementMarker({ badge }: { badge: AchievementBadge }) {
  const { nextAt, progress } = badge.progress;
  return (
    <HoverCard
      trigger={
        <ProgressRing
          value={nextAt === null ? 1 : progress}
          max={1}
          width="fill"
          height="fill"
          className="rounded-full"
        >
          {achievementIcon(badge.icon, "size-3 text-accent")}
        </ProgressRing>
      }
      content={<AchievementDetails badge={badge} />}
    />
  );
}

function LevelBadge({ level }: { level: number }) {
  const { t } = useI18n();
  const levelText = t("earn.level", { level });
  return (
    <TreeNodeRimBadge variant="success" title={levelText} aria-label={levelText}>
      {level}
    </TreeNodeRimBadge>
  );
}

function RolledMarker() {
  const { t } = useI18n();
  return <IconRimBadge icon={Dices} label={t("earn.rolled")} variant="accent" />;
}

export function deedRimMarkers(leaf: TreeLeaf<DeedLeaf>) {
  return [
    <LevelBadge key="level" level={leaf.level} />,
    <PriceRimMarker key="price" price={leaf.price} status={leaf.status} />,
    ...(leaf.isRolled ? [<RolledMarker key="rolled" />] : []),
    ...examplesRimMarkers(leaf.examples),
    ...leaf.badges.map((badge) => (
      <AchievementMarker key={badge.achievementId} badge={badge} />
    )),
  ];
}
