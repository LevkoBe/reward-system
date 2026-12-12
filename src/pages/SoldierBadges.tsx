import { Unit } from "@levkobe/c7one-dev";
import { Purse } from "../derived/derived";
import { useI18n } from "../i18n/i18n";
import type { CoinKind } from "../rules/rules";
import { PurseBadges } from "./CoinBadge";

export function SoldierBadges({ coins }: { coins: readonly CoinKind[] }) {
  const { t } = useI18n();
  if (coins.length === 0) return <Unit as="span">{t("kingdom.noSoldiers")}</Unit>;
  return <PurseBadges purse={Purse.of(coins.map((coin) => ({ count: 1, coin })))} />;
}
