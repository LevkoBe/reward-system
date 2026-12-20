import { useState } from "react";
import { ArrowRight, X } from "lucide-react";
import { Body, Box, Button, Icon, Input, Modal, Select } from "@levkobe/c7one-dev";
import { useWalletCommands } from "../commands/commands";
import type { Exchange } from "../data/data";
import { canExchange, receivedPriceOf, type Purse } from "../derived/derived";
import { useI18n } from "../i18n/i18n";
import type { CoinKind } from "../rules/rules";
import { CoinBadge } from "./CoinBadge";
import { useCoins } from "./useCoins";

interface ExchangeKinds {
  from: CoinKind;
  to: CoinKind;
}

const firstKinds: ExchangeKinds = { from: "copper", to: "bronze" };

function isCountWithin(count: number, maxCount: number): boolean {
  return Number.isInteger(count) && count >= 1 && count <= maxCount;
}

function ExchangeArrow({ exchange }: { exchange: Exchange }) {
  return (
    <>
      <CoinBadge price={{ count: exchange.giveCount, coin: exchange.from }} />
      <Icon icon={ArrowRight} className="shrink-0" />
      <CoinBadge price={receivedPriceOf(exchange)} />
    </>
  );
}

function PendingExchanges({ exchanges, onCancel }: { exchanges: readonly Exchange[]; onCancel: (exchange: Exchange) => void }) {
  const { t } = useI18n();
  if (exchanges.length === 0) return null;
  return (
    <Box flow="column" width="fill" data-pending-exchanges="" className="gap-2 pt-4">
      <Body size="sm" muted>{t("exchange.waiting")}</Body>
      {exchanges.map((exchange) => (
        <Box key={exchange.id} flow="row" width="fill" className="c7-align gap-2">
          <ExchangeArrow exchange={exchange} />
          <Button variant="ghost" size="sm" onClick={() => onCancel(exchange)}>
            <Icon icon={X} />
            {t("exchange.cancel")}
          </Button>
        </Box>
      ))}
    </Box>
  );
}

interface ExchangeDialogProps {
  memberId: string;
  available: Purse;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function ExchangeDialog({ memberId, available, open, onOpenChange }: ExchangeDialogProps) {
  const { t } = useI18n();
  const { coinItems, price } = useCoins();
  const { fee, pendingExchanges, requestExchange, cancelExchange } = useWalletCommands(memberId);
  const [kinds, setKinds] = useState(firstKinds);
  const [typedCount, setTypedCount] = useState<number>();
  const maxCount = available.count(kinds.from);
  const coinExchange = { ...kinds, giveCount: typedCount ?? maxCount, fee };
  const countIsValid = isCountWithin(coinExchange.giveCount, maxCount);
  const receivedCount = countIsValid ? receivedPriceOf(coinExchange).count : 0;
  const changeKinds = (patch: Partial<ExchangeKinds>) => {
    setKinds((current) => ({ ...current, ...patch }));
    setTypedCount(undefined);
  };
  const changeOpen = (nextOpen: boolean) => {
    setTypedCount(undefined);
    onOpenChange(nextOpen);
  };
  const confirm = () => {
    requestExchange(coinExchange);
    setTypedCount(undefined);
  };

  return (
    <Modal
      open={open}
      onOpenChange={changeOpen}
      title={t("exchange.title")}
      description={fee > 0 ? t("exchange.fee", { fee: price({ count: fee, coin: "copper" }) }) : t("exchange.free")}
      footer={
        <Button disabled={!countIsValid || !canExchange(available, coinExchange)} onClick={confirm}>
          {t("wallet.exchange")}
        </Button>
      }
    >
      <Box flow="row" width="fill" className="c7-align gap-2">
        <Input
          type="number"
          min={1}
          max={maxCount}
          width={20}
          error={!countIsValid}
          aria-label={t("exchange.give")}
          value={coinExchange.giveCount}
          onChange={(event) => setTypedCount(Number(event.target.value))}
        />
        <Select
          aria-label={t("exchange.from")}
          items={coinItems}
          value={kinds.from}
          onSelect={(coin) => changeKinds({ from: coin as CoinKind })}
        />
        <Icon icon={ArrowRight} className="shrink-0" />
        <Select
          aria-label={t("exchange.to")}
          items={coinItems}
          value={kinds.to}
          onSelect={(coin) => changeKinds({ to: coin as CoinKind })}
        />
      </Box>
      <Box flow="row" width="fill" data-exchange-yield="" className="c7-align gap-2 pt-3">
        <Body>{t("exchange.receive")}</Body>
        <CoinBadge price={{ count: receivedCount, coin: kinds.to }} />
      </Box>
      <PendingExchanges exchanges={pendingExchanges} onCancel={cancelExchange} />
    </Modal>
  );
}
