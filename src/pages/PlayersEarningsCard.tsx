import { LineChart } from "@levkobe/c7one-dev/charts";
import type { TimeWindow } from "@levkobe/c7one-dev/progression";
import { usePlayersDailyEarnings } from "../commands/commands";
import { useI18n } from "../i18n/i18n";
import { StatsCard } from "./StatsCard";
import { useKingdomOwnerById } from "./useKingdomOwnerById";

export function PlayersEarningsCard({ window }: { window: TimeWindow }) {
  const { t } = useI18n();
  const ownerById = useKingdomOwnerById();
  const earnings = usePlayersDailyEarnings(window).flatMap(({ memberId, days }) => {
    const owner = ownerById.get(memberId);
    return days.map((dailyEarning) => ({ ...dailyEarning, player: owner?.name ?? "", color: owner?.color }));
  });
  return (
    <StatsCard title={t("stats.playersEarningsPerDay")} isEmpty={earnings.length === 0}>
      <LineChart items={earnings} x="day" y="earned" series="player" color="color" variant="area" />
    </StatsCard>
  );
}
