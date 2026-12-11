import { useMemo } from "react";
import { Body, Box } from "@levkobe/c7one-dev";
import { WaffleChart } from "@levkobe/c7one-dev/charts";
import { useRows } from "../data/data";
import { jarCoinsOf, Purse } from "../derived/derived";
import { useI18n } from "../i18n/i18n";
import { coinBackgroundOf, PurseBadges } from "./CoinBadge";

const jarFreeCells = 30;

export function CompletionJar({ memberId }: { memberId: string }) {
  const { t } = useI18n();
  const ledger = useRows("ledger");
  const coins = useMemo(() => jarCoinsOf(memberId, ledger), [memberId, ledger]);
  const cells = coins.map((coin) => ({ background: coinBackgroundOf(coin), label: t(`choice.coin.${coin}`) }));
  return (
    <Box flow="column" width="fill" className="c7-align gap-3">
      <Box width="fill" height={60} className="c7-round border-2 border-t-0 border-border bg-bg-base/50 px-3 pb-3">
        <WaffleChart items={cells} aspect={2.4} freeCells={jarFreeCells} cellShape="circle" width="fill" height="fill" aria-label={t("profile.jar")} />
      </Box>
      {coins.length === 0 ? (
        <Body className="text-fg-muted">{t("profile.jarEmpty")}</Body>
      ) : (
        <PurseBadges purse={Purse.of(coins.map((coin) => ({ count: 1, coin })))} />
      )}
    </Box>
  );
}
