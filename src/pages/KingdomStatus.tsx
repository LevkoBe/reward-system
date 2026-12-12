import { useMemo } from "react";
import { CalendarClock, Clock, Skull, Sunrise, Swords } from "lucide-react";
import { Box, Button, Icon, Item, Unit } from "@levkobe/c7one-dev";
import { isKingdomTestClockOn, skipKingdomHours, useKingdomNow } from "../commands/commands";
import { useRows } from "../data/data";
import { dayIndexOf, msUntilNextTick, upcomingSoldierChangeOf, type KingdomMap } from "../derived/derived";
import { useI18n } from "../i18n/i18n";
import { dayMs, tickMs } from "../rules/rules";
import { SoldierBadges } from "./SoldierBadges";

const secondMs = 1000;

function minutesAndSeconds(durationMs: number): string {
  const totalSeconds = Math.max(0, Math.ceil(durationMs / secondMs));
  const seconds = String(totalSeconds % 60).padStart(2, "0");
  return `${Math.floor(totalSeconds / 60)}:${seconds}`;
}

function TimeSkipButtons() {
  const { t } = useI18n();
  return (
    <Box flow="row" className="inline-flex c7-align gap-2">
      <Button variant="secondary" size="sm" onClick={() => skipKingdomHours(1)}>
        <Icon icon={Clock} />
        {t("kingdom.testHourPassed")}
      </Button>
      <Button variant="secondary" size="sm" onClick={() => skipKingdomHours(dayMs / tickMs)}>
        <Icon icon={CalendarClock} />
        {t("kingdom.testDayPassed")}
      </Button>
    </Box>
  );
}

function useUpcomingSoldierChange(memberId: string, now: Date) {
  const ledger = useRows("ledger");
  const today = dayIndexOf(now.getTime());
  return useMemo(() => upcomingSoldierChangeOf(ledger, memberId, today), [ledger, memberId, today]);
}

export function KingdomStatus({ map, memberId }: { map: KingdomMap; memberId: string }) {
  const { t } = useI18n();
  const now = useKingdomNow(secondMs);
  const upcoming = useUpcomingSoldierChange(memberId, now);
  return (
    <Box flow="row" width="fill" className="c7-align flex-wrap gap-x-6 gap-y-2 px-6 py-3 text-sm">
      <Item icon={Swords} trailing={<SoldierBadges coins={map.soldierCoinsOf(memberId)} />}>
        {t("kingdom.army")}
      </Item>
      <Item icon={Sunrise} trailing={<SoldierBadges coins={upcoming.gained} />}>
        {t("kingdom.tomorrow")}
      </Item>
      {upcoming.lost.length > 0 && (
        <Item icon={Skull} trailing={<SoldierBadges coins={upcoming.lost} />}>
          {t("kingdom.losses")}
        </Item>
      )}
      <Unit as="span" className="text-fg-muted">
        {t("kingdom.nextMove", { time: minutesAndSeconds(msUntilNextTick(now)) })}
      </Unit>
      {isKingdomTestClockOn && <TimeSkipButtons />}
      <Unit as="span" className="text-fg-muted">
        {map.isDefending(memberId) ? t("kingdom.defending") : t("kingdom.marching")}
      </Unit>
    </Box>
  );
}
