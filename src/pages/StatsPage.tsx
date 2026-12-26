import { useState, type ReactNode } from "react";
import { Box, Select, Surface, type LayoutProps } from "@levkobe/c7one-dev";
import { BarChart, Heatmap, LineChart } from "@levkobe/c7one-dev/charts";
import { periodWindow } from "@levkobe/c7one-dev/progression";
import { useMemberStats, usePlayersDailyEarnings, useStreakmap } from "../commands/commands";
import { useI18n } from "../i18n/i18n";
import { useCategoryColors } from "../look/look";
import {
  periodOptions,
  reportPeriods,
  type ReportPeriod,
} from "../rules/rules";
import { useCurrentMember } from "../session/session";
import { Streakmap } from "./Streakmap";
import { useKingdomOwnerById } from "./useKingdomOwnerById";
import { usePlayerItems } from "./usePlayerItems";

function StatsCard({
  title,
  isEmpty,
  width = "fill<48rem",
  children,
}: {
  title: string;
  isEmpty: boolean;
  width?: LayoutProps["width"];
  children: ReactNode;
}) {
  const { t } = useI18n();
  return (
    <Surface elevated width={width} title={title}>
      {isEmpty ? <p className="text-fg-muted">{t("stats.empty")}</p> : children}
    </Surface>
  );
}

function PlayersEarningsCard({ period }: { period: ReportPeriod }) {
  const { t } = useI18n();
  const ownerById = useKingdomOwnerById();
  const earnings = usePlayersDailyEarnings(periodWindow(period, new Date(), periodOptions)).flatMap(({ memberId, days }) => {
    const owner = ownerById.get(memberId);
    return days.map((dailyEarning) => ({ ...dailyEarning, player: owner?.name ?? "", color: owner?.color }));
  });
  return (
    <StatsCard title={t("stats.playersEarningsPerDay")} isEmpty={earnings.length === 0}>
      <LineChart items={earnings} x="day" y="earned" series="player" color="color" variant="area" />
    </StatsCard>
  );
}

function MemberStatsView({
  memberId,
  period,
}: {
  memberId: string;
  period: ReportPeriod;
}) {
  const { t } = useI18n();
  const stats = useMemberStats(memberId);
  const window = periodWindow(period, new Date(), periodOptions);
  const dailyEarnings = stats.dailyEarnings(window);
  const categoryColors = useCategoryColors();
  const categoryEarnings = stats
    .earnedByTopCategory(window)
    .map((earning) => ({ ...earning, color: categoryColors.colorOf(earning.categoryId) }));
  const completedDays = stats.completedPerDay();
  const streakmapRows = useStreakmap(memberId);
  return (
    <>
      <StatsCard
        title={t("stats.earningsPerDay")}
        isEmpty={dailyEarnings.length === 0}
      >
        <LineChart items={dailyEarnings} x="day" y="earned" variant="area" />
      </StatsCard>
      <PlayersEarningsCard period={period} />
      <StatsCard
        title={t("stats.byCategory")}
        isEmpty={categoryEarnings.length === 0}
      >
        <BarChart items={categoryEarnings} x="category" y="earned" color="color" />
      </StatsCard>
      <StatsCard
        title={t("stats.completedPerDay")}
        isEmpty={completedDays.length === 0}
      >
        <Heatmap items={completedDays} />
      </StatsCard>
      <StatsCard title={t("stats.streakmap")} width="fill<64rem" isEmpty={streakmapRows.length === 0}>
        <Streakmap rows={streakmapRows} />
      </StatsCard>
    </>
  );
}

export function StatsPage() {
  const { t } = useI18n();
  const currentMember = useCurrentMember();
  const playerItems = usePlayerItems();
  const [period, setPeriod] = useState<ReportPeriod>("month");
  const [pickedMemberId, setPickedMemberId] = useState<string>();
  if (!currentMember) return null;
  const picksMember = currentMember.role === "admin";
  const memberId = picksMember
    ? (pickedMemberId ?? playerItems[0]?.value)
    : currentMember.id;
  const periodItems = reportPeriods.map((value) => ({
    value,
    label: t(`period.${value}`),
  }));
  return (
    <Box flow="column" width="fill" className="c7-align gap-4 p-6">
      <Box flow="row" width="fill<48rem" className="flex-wrap gap-2">
        {picksMember && (
          <Select
            aria-label={t("stats.member")}
            items={playerItems}
            value={memberId}
            onSelect={setPickedMemberId}
            width="40-"
          />
        )}
        <Select
          aria-label={t("period")}
          items={periodItems}
          value={period}
          onSelect={(value) => setPeriod(value as ReportPeriod)}
          width="40-"
        />
      </Box>
      {memberId && <MemberStatsView memberId={memberId} period={period} />}
    </Box>
  );
}
