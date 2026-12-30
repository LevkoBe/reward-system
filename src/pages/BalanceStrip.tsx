import { useState } from "react";
import { ArrowLeftRight, Coins, Hourglass, Send, Wallet } from "lucide-react";
import { Box, Button, Unit } from "@levkobe/c7one-dev";
import { useDaySubmission } from "../commands/commands";
import { useI18n } from "../i18n/i18n";
import { PurseBadges } from "./CoinBadge";
import { ExchangeDialog } from "./ExchangeDialog";
import { LabelledStat } from "./LabelledStat";
import { useWallet } from "./useWallet";

export function BalanceStrip({ memberId }: { memberId: string }) {
  const { t } = useI18n();
  const wallet = useWallet(memberId);
  const day = useDaySubmission(memberId);
  const pendingAfterSubmit = wallet.pending.plus(day.expectedPay);
  const [isExchanging, setIsExchanging] = useState(false);
  return (
    <Box flow="row" width="fill" className="c7-align flex-wrap gap-x-4 gap-y-2 px-4 py-2 sm:gap-x-6 sm:px-6">
      <LabelledStat icon={Coins} label={t("earn.balance")} value={<PurseBadges purse={wallet.balance} />} />
      <LabelledStat icon={Wallet} label={t("earn.available")} value={<PurseBadges purse={wallet.available} />} />
      <LabelledStat
        icon={Hourglass}
        label={t("earn.pending")}
        value={
          <Unit as="span" data-pending-at-stake={pendingAfterSubmit.copperValue() < 0 || undefined} className="data-pending-at-stake:opacity-50">
            <PurseBadges purse={pendingAfterSubmit} />
          </Unit>
        }
      />
      <Button variant="secondary" size="sm" icon={Send} disabled={!day.canSubmit} onClick={day.submitToday}>
        {t("earn.submitDay")}
      </Button>
      <Button variant="secondary" size="sm" icon={ArrowLeftRight} onClick={() => setIsExchanging(true)}>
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
