import { useMemo } from "react";
import { Body, Box, Heading, Unit } from "@levkobe/c7one-dev";
import type { KingdomMap } from "../derived/derived";
import { useI18n } from "../i18n/i18n";
import { ColorDot } from "./CoinBadge";
import { SoldierBadges } from "./SoldierBadges";
import { useKingdomOwnerById } from "./useKingdomOwnerById";

export function KingdomLeaderboard({ map }: { map: KingdomMap }) {
  const { t, tn } = useI18n();
  const ownerById = useKingdomOwnerById();
  const territories = useMemo(() => map.territories(), [map]);
  return (
    <Box flow="column" width="18rem" className="shrink-0 gap-3 px-4 py-4 max-md:w-full">
      <Heading level={3}>{t("kingdom.leaderboard")}</Heading>
      {territories.length === 0 && <Body className="text-sm text-fg-muted">{t("kingdom.noKingdoms")}</Body>}
      {territories.map(({ memberId, size }) => {
        const owner = ownerById.get(memberId);
        return (
          <Box key={memberId} flow="column" width="fill" className="gap-1 text-sm">
            <Box flow="row" className="inline-flex c7-align gap-2">
              {owner && <ColorDot background={owner.color}>{owner.symbol}</ColorDot>}
              <Unit as="span" className="font-medium">{owner?.name}</Unit>
              <Unit as="span" className="text-fg-muted">{tn("kingdom.territory", size)}</Unit>
            </Box>
            <SoldierBadges coins={map.soldierCoinsOf(memberId)} />
          </Box>
        );
      })}
    </Box>
  );
}
