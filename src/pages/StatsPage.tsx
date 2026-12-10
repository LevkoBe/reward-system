import { useState, type ReactNode } from "react";
import { Box, Collection, Item, Select, Surface } from "@levkobe/c7one-dev";
import { BarChart, Heatmap, LineChart } from "@levkobe/c7one-dev/charts";
import { periodWindow } from "@levkobe/c7one-dev/progression";
import { useMemberStats } from "../commands/commands";
import { useRows } from "../data/data";
import { useI18n } from "../i18n/i18n";
import {
  periodOptions,
  reportPeriods,
  type ReportPeriod,
} from "../rules/rules";
import { useCurrentMember } from "../session/session";
import { useMemberNameById } from "./useMemberNameById";

function StatsCard({
  title,
  isEmpty,
  children,
}: {
  title: string;
  isEmpty: boolean;
  children: ReactNode;
}) {
  const { t } = useI18n();
  return (
    <Surface elevated width="fill<48rem" title={title}>
      {isEmpty ? <p className="text-fg-muted">{t("stats.empty")}</p> : children}
    </Surface>
  );
}

function MemberStatsView({
  memberId,
  period,
}: {
  memberId: string;
  period: ReportPeriod;
}) {
  const { t, tn } = useI18n();
  const stats = useMemberStats(memberId);
  const window = periodWindow(period, new Date(), periodOptions);
  const dailyEarnings = stats.dailyEarnings(window);
  const categoryEarnings = stats.earnedByTopCategory(window);
  const completedDays = stats.completedPerDay();
  const streaks = stats.streaks();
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
        <BarChart items={categoryEarnings} x="category" y="earned" />
      </StatsCard>
      <StatsCard
        title={t("stats.completedPerDay")}
        isEmpty={completedDays.length === 0}
      >
        <Heatmap items={completedDays} />
      </StatsCard>
      <StatsCard title={t("stats.streaks")} isEmpty={streaks.length === 0}>
        <Collection
          items={streaks}
          keyExtractor={(deedStreak) => deedStreak.deed.id}
          renderItem={({ deed, current, best }) => (
            <Item
              width="fill"
              description={tn("stats.bestStreak", best)}
              trailing={tn("stats.streakDays", current)}
            >
              {deed.name}
            </Item>
          )}
        />
      </StatsCard>
    </>
  );
}

function usePlayerItems() {
  const members = useRows("members");
  const memberNameById = useMemberNameById();
  return members
    .filter((member) => member.role === "player")
    .map((member) => ({
      value: member.id,
      label: memberNameById.get(member.id) ?? "",
    }));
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
