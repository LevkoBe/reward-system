import { ChevronsUp, Dices } from "lucide-react";
import { HoverCard, ProgressRing } from "@levkobe/c7one-dev";
import type { TreeLeaf } from "@levkobe/c7one-dev/graph";
import { useI18n } from "../i18n/i18n";
import { achievementIcon, type AchievementBadge } from "./achievementBadge";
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
    ...leaf.badges.map((badge) => (
      <AchievementMarker key={badge.achievementId} badge={badge} />
    )),
  ];
}
