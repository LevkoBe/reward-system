import { Clock, Skull, Sunrise, Swords } from "lucide-react";
import { Box, Button, Icon, Unit, useNow } from "@levkobe/c7one-dev";
import { msUntilNextTick, type KingdomMap } from "../derived/derived";
import { useI18n } from "../i18n/i18n";
import type { ForcedEventKind } from "../rules/rules";
import { LabelledStat } from "./LabelledStat";
import { SoldierBadges } from "./SoldierBadges";

const secondMs = 1000;

function minutesAndSeconds(durationMs: number): string {
  const totalSeconds = Math.max(0, Math.ceil(durationMs / secondMs));
  const seconds = String(totalSeconds % 60).padStart(2, "0");
  return `${String(Math.floor(totalSeconds / 60)).padStart(2, "0")}:${seconds}`;
}

function TestTimeButtons({ onForceEvent }: { onForceEvent: (kind: ForcedEventKind) => void }) {
  const { t } = useI18n();
  return (
    <Box flow="row" className="inline-flex c7-align gap-2">
      <Button variant="secondary" size="sm" onClick={() => onForceEvent("move")}>
        <Icon icon={Clock} />
        {t("kingdom.testNextMove")}
      </Button>
      <Button variant="secondary" size="sm" onClick={() => onForceEvent("dawn")}>
        <Icon icon={Sunrise} />
        {t("kingdom.testNextDawn")}
      </Button>
    </Box>
  );
}

function NextMoveCountdown() {
  const { t } = useI18n();
  const now = useNow(secondMs);
  return (
    <Unit as="span" className="text-fg-muted tabular-nums">
      {t("kingdom.nextMove", { time: minutesAndSeconds(msUntilNextTick(now)) })}
    </Unit>
  );
}

interface KingdomStatusProps {
  map: KingdomMap;
  memberId: string;
  onForceEvent: (kind: ForcedEventKind) => void;
}

export function KingdomStatus({ map, memberId, onForceEvent }: KingdomStatusProps) {
  const { t } = useI18n();
  const upcoming = map.upcomingChangeOf(memberId);
  return (
    <Box flow="row" width="fill" className="c7-align flex-wrap gap-x-4 gap-y-2 px-4 py-2 text-sm sm:gap-x-6 sm:px-6">
      <LabelledStat icon={Swords} label={t("kingdom.army")} value={<SoldierBadges coins={map.soldierCoinsOf(memberId)} />} />
      <LabelledStat icon={Sunrise} label={t("kingdom.tomorrow")} value={<SoldierBadges coins={upcoming.gained} />} />
      {map.isHomeTaken(memberId) && !map.needsHome(memberId) && (
        <Unit as="span" className="text-error">{t("kingdom.homeTaken")}</Unit>
      )}
      {upcoming.lost.length > 0 && (
        <LabelledStat icon={Skull} label={t("kingdom.losses")} value={<SoldierBadges coins={upcoming.lost} />} />
      )}
      <NextMoveCountdown />
      {import.meta.env.DEV && <TestTimeButtons onForceEvent={onForceEvent} />}
      <Unit as="span" className="text-fg-muted">
        {map.isDefending(memberId) ? t("kingdom.defending") : t("kingdom.marching")}
      </Unit>
    </Box>
  );
}
