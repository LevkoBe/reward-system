import { useMemo } from "react";
import { Trophy } from "lucide-react";
import { Box, Progress, Unit } from "@levkobe/c7one-dev";
import type { KingdomMap } from "../derived/derived";
import { useI18n } from "../i18n/i18n";
import { winningTerritoryShare } from "../rules/rules";
import { LabelledStat } from "./LabelledStat";
import { useKingdomOwnerById } from "./useKingdomOwnerById";

const targetPercent = winningTerritoryShare * 100;

export function KingdomWinProgress({ map }: { map: KingdomMap }) {
  const { t } = useI18n();
  const ownerById = useKingdomOwnerById();
  const largestTerritory = useMemo(() => map.territories().find(({ size }) => size > 0), [map]);
  if (!largestTerritory) return null;
  const leader = ownerById.get(largestTerritory.memberId);
  const share = largestTerritory.sharePercent;
  const goalText = t("kingdom.leaderGoal", { target: targetPercent });
  return (
    <LabelledStat
      icon={Trophy}
      label={t("kingdom.leader")}
      value={
        <Box flow="row" title={goalText} className="inline-flex c7-align gap-2">
          <Unit as="span" className="max-w-32 truncate font-medium">{leader?.name}</Unit>
          <Progress
            aria-label={goalText}
            value={Math.min(share, targetPercent)}
            max={targetPercent}
            className="w-24"
            color={leader?.color}
          />
          <Unit as="span" className="tabular-nums">{t("kingdom.leaderShare", { share, target: targetPercent })}</Unit>
        </Box>
      }
    />
  );
}
