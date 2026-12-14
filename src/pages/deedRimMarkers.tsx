import { ChevronsUp, Dices } from "lucide-react";
import { Box, HoverCard, ProgressRing } from "@levkobe/c7one-dev";
import type { TreeLeaf } from "@levkobe/c7one-dev/graph";
import { useI18n } from "../i18n/i18n";
import { achievementIcon, closestToUnlocking, type AchievementBadge } from "./achievementBadge";
import { AchievementDetails } from "./AchievementTile";
import { IconRimBadge } from "./IconRimBadge";
import { textListRimMarkers } from "./ItemTextLists";
import { PaymentRimMarker } from "./PaymentChip";
import { PriceRimMarker } from "./PriceRimMarker";
import type { PaidLeaf } from "./pricedLeaf";
import { streakRimMarkers } from "./StreakMarks";

export type DeedLeaf = PaidLeaf & {
  level: number;
  streak: number;
  badges: AchievementBadge[];
  isFinished: boolean;
  isRolled: boolean;
};

function AchievementList({ badges }: { badges: readonly AchievementBadge[] }) {
  return (
    <Box flow="column" className="gap-3">
      {badges.map((badge) => (
        <Box key={badge.achievementId} flow="row" className="items-start gap-2">
          {achievementIcon(badge.icon, "mt-0.5 size-4 shrink-0 text-accent")}
          <AchievementDetails badge={badge} />
        </Box>
      ))}
    </Box>
  );
}

function AchievementMarker({ shownBadge, badges }: { shownBadge: AchievementBadge; badges: readonly AchievementBadge[] }) {
  const { nextAt, progress } = shownBadge.progress;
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
          {achievementIcon(shownBadge.icon, "size-3 text-accent")}
        </ProgressRing>
      }
      content={<AchievementList badges={badges} />}
    />
  );
}

function achievementMarkers(badges: readonly AchievementBadge[]) {
  const shownBadge = closestToUnlocking(badges);
  return shownBadge ? [<AchievementMarker key="achievements" shownBadge={shownBadge} badges={badges} />] : [];
}

function LevelBadge({ level }: { level: number }) {
  const { t } = useI18n();
  return <IconRimBadge icon={ChevronsUp} label={t("earn.level", { level })} variant="success" count={level} />;
}

function RolledMarker() {
  const { t } = useI18n();
  return <IconRimBadge icon={Dices} label={t("earn.rolled")} variant="accent" />;
}

export function deedRimMarkers(leaf: TreeLeaf<DeedLeaf>) {
  return [
    ...(leaf.level > 0 ? [<LevelBadge key="level" level={leaf.level} />] : []),
    ...streakRimMarkers(leaf.streak),
    <PriceRimMarker key="price" price={leaf.price} />,
    <PaymentRimMarker key="payment" payment={leaf.payment} />,
    ...(leaf.isRolled ? [<RolledMarker key="rolled" />] : []),
    ...textListRimMarkers(leaf),
    ...achievementMarkers(leaf.badges),
  ];
}
