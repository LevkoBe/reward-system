import { useState } from "react";
import { Box, Select } from "@levkobe/c7one-dev";
import { BarChart, Heatmap, LineChart } from "@levkobe/c7one-dev/charts";
import { periodWindow } from "@levkobe/c7one-dev/progression";
import { useMemberStats, useStreakmap } from "../commands/commands";
import { useI18n } from "../i18n/i18n";
import { useCategoryColors } from "../look/look";
import { periodOptions, type ReportPeriod } from "../rules/rules";
import { useCurrentMember } from "../session/session";
import { PeriodSelect } from "./PeriodSelect";
import { StatsCard } from "./StatsCard";
import { Streakmap } from "./Streakmap";
import { usePlayerItems } from "./usePlayerItems";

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
        <PeriodSelect period={period} onSelect={setPeriod} />
      </Box>
      {memberId && <MemberStatsView memberId={memberId} period={period} />}
    </Box>
  );
}
