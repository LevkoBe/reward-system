import { useState } from "react";
import { ArrowLeftRight, Coins, Hourglass, Wallet } from "lucide-react";
import { Box, Button, Icon, Item } from "@levkobe/c7one-dev";
import { useI18n } from "../i18n/i18n";
import { PurseBadges } from "./CoinBadge";
import { ExchangeDialog } from "./ExchangeDialog";
import { useWallet } from "./useWallet";

export function BalanceStrip({ memberId }: { memberId: string }) {
  const { t } = useI18n();
  const wallet = useWallet(memberId);
  const [isExchanging, setIsExchanging] = useState(false);
  return (
    <Box flow="row" width="fill" className="gap-6 px-6 py-3 flex-wrap c7-align">
      <Item icon={Coins} trailing={<PurseBadges purse={wallet.balance} />}>
        {t("earn.balance")}
      </Item>
      <Item icon={Wallet} trailing={<PurseBadges purse={wallet.available} />}>
        {t("earn.available")}
      </Item>
      <Item icon={Hourglass} trailing={<PurseBadges purse={wallet.pending} />}>
        {t("earn.pending")}
      </Item>
      <Button variant="secondary" size="sm" onClick={() => setIsExchanging(true)}>
        <Icon icon={ArrowLeftRight} />
        {t("wallet.exchange")}
      </Button>
      <ExchangeDialog
        memberId={memberId}
        available={wallet.available}
        open={isExchanging}
        onOpenChange={setIsExchanging}
      />
    </Box>
  );
}
