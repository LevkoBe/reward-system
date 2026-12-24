import { Body } from "@levkobe/c7one-dev";
import type { KingdomMap } from "../derived/derived";
import { useI18n } from "../i18n/i18n";
import { useKingdomOwnerById } from "./useKingdomOwnerById";

interface KingdomBannerProps {
  map: KingdomMap;
  hasStarted: boolean;
  isOnline: boolean;
}

function useBannerText({ map, hasStarted, isOnline }: KingdomBannerProps): string | undefined {
  const { t, locale } = useI18n();
  const ownerById = useKingdomOwnerById();
  const { winner } = map;
  if (winner) {
    const winnerSize = map.territories().find((territory) => territory.memberId === winner.memberId)?.size ?? 0;
    const share = Math.round((100 * winnerSize) / map.board.squareCount);
    return t("kingdom.winner", { name: ownerById.get(winner.memberId)?.name ?? "", share });
  }
  if (!hasStarted) return t("kingdom.startsAt", { time: new Date(map.gameInfo.startsAtMs).toLocaleString(locale) });
  return isOnline ? undefined : t("kingdom.offline");
}

export function KingdomBanner(props: KingdomBannerProps) {
  const text = useBannerText(props);
  return text ? <Body className="px-4 py-2 font-medium sm:px-6">{text}</Body> : null;
}
