import { Coins, Hourglass, Wallet } from "lucide-react";
import { Box, Item } from "@levkobe/c7one-dev";
import { useI18n } from "../i18n/i18n";
import { useCurrency } from "./useCurrency";
import { useWallet } from "./useWallet";

export function BalanceStrip({ memberId }: { memberId: string }) {
  const { t } = useI18n();
  const { amount } = useCurrency();
  const wallet = useWallet(memberId);
  return (
    <Box flow="row" width="fill" className="gap-6 px-6 py-3 flex-wrap">
      <Item icon={Coins} trailing={amount(wallet.balance)}>
        {t("earn.balance")}
      </Item>
      <Item icon={Wallet} trailing={amount(wallet.available)}>
        {t("earn.available")}
      </Item>
      <Item icon={Hourglass} trailing={amount(wallet.pending)}>
        {t("earn.pending")}
      </Item>
    </Box>
  );
}
