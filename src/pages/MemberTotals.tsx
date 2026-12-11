import { Coins, TrendingUp } from "lucide-react";
import { Box, Item } from "@levkobe/c7one-dev";
import { useRows } from "../data/data";
import { balance, lifetimeEarned } from "../derived/derived";
import { useI18n } from "../i18n/i18n";
import { PurseBadges } from "./CoinBadge";

export function MemberTotals({ memberId }: { memberId: string }) {
  const { t } = useI18n();
  const ledger = useRows("ledger");
  return (
    <Box flow="column" width="fill">
      <Item icon={Coins} trailing={<PurseBadges purse={balance(memberId, ledger)} />}>
        {t("earn.balance")}
      </Item>
      <Item icon={TrendingUp} trailing={<PurseBadges purse={lifetimeEarned(memberId, ledger)} />}>
        {t("member.lifetimeEarned")}
      </Item>
    </Box>
  );
}
