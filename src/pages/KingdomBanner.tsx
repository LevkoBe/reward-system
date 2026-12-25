import { Body } from "@levkobe/c7one-dev";
import type { KingdomMap } from "../derived/derived";
import { useI18n } from "../i18n/i18n";
import { useKingdomOwnerById } from "./useKingdomOwnerById";

function BannerText({ text }: { text: string }) {
  return <Body className="px-4 py-2 font-medium sm:px-6">{text}</Body>;
}

interface KingdomWinnerBannerProps {
  map: KingdomMap;
  textOf: (winner: { name: string; share: number }) => string;
}

export function KingdomWinnerBanner({ map, textOf }: KingdomWinnerBannerProps) {
  const ownerById = useKingdomOwnerById();
  if (!map.winner) return null;
  const { memberId } = map.winner;
  return <BannerText text={textOf({ name: ownerById.get(memberId)?.name ?? "", share: map.sharePercentOf(memberId) })} />;
}

interface KingdomBannerProps {
  map: KingdomMap;
  hasStarted: boolean;
  isOnline: boolean;
}

export function KingdomBanner({ map, hasStarted, isOnline }: KingdomBannerProps) {
  const { t, locale } = useI18n();
  if (map.winner) return <KingdomWinnerBanner map={map} textOf={(winner) => t("kingdom.winner", winner)} />;
  if (!hasStarted) return <BannerText text={t("kingdom.startsAt", { time: new Date(map.gameInfo.startsAtMs).toLocaleString(locale) })} />;
  return isOnline ? null : <BannerText text={t("kingdom.offline")} />;
}
