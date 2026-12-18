import { useState } from "react";
import { ArrowLeftRight, Coins, Hourglass, Send, Wallet } from "lucide-react";
import { Box, Button, Icon, Unit } from "@levkobe/c7one-dev";
import { useDaySubmission } from "../commands/commands";
import { useI18n } from "../i18n/i18n";
import { PurseBadges } from "./CoinBadge";
import { ExchangeDialog } from "./ExchangeDialog";
import { LabelHiddenOnPhones } from "./LabelHiddenOnPhones";
import { LabelledStat } from "./LabelledStat";
import { useWallet } from "./useWallet";

export function BalanceStrip({ memberId }: { memberId: string }) {
  const { t } = useI18n();
  const wallet = useWallet(memberId);
  const day = useDaySubmission(memberId);
  const pendingWithStake = wallet.pending.plus(day.stake);
  const [isExchanging, setIsExchanging] = useState(false);
  return (
    <Box flow="row" width="fill" className="c7-align flex-wrap gap-x-4 gap-y-2 px-4 py-2 sm:gap-x-6 sm:px-6">
      <LabelledStat icon={Coins} label={t("earn.balance")} value={<PurseBadges purse={wallet.balance} />} />
      <LabelledStat icon={Wallet} label={t("earn.available")} value={<PurseBadges purse={wallet.available} />} />
      <LabelledStat
        icon={Hourglass}
        label={t("earn.pending")}
        value={
          <Unit as="span" data-pending-at-stake={pendingWithStake.copperValue() < 0 || undefined} className="data-pending-at-stake:opacity-50">
            <PurseBadges purse={pendingWithStake} />
          </Unit>
        }
      />
      <Button variant="secondary" size="sm" title={t("earn.submitDay")} disabled={!day.canSubmit} onClick={day.submitToday}>
        <Icon icon={Send} />
        <LabelHiddenOnPhones>{t("earn.submitDay")}</LabelHiddenOnPhones>
      </Button>
      <Button variant="secondary" size="sm" title={t("wallet.exchange")} onClick={() => setIsExchanging(true)}>
        <Icon icon={ArrowLeftRight} />
        <LabelHiddenOnPhones>{t("wallet.exchange")}</LabelHiddenOnPhones>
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
