import { useState } from "react";
import { ArrowRight } from "lucide-react";
import { Box, Button, Icon, Input, Modal, Select } from "@levkobe/c7one-dev";
import { canExchange, useWalletCommands } from "../commands/commands";
import type { Purse } from "../derived/derived";
import { useI18n } from "../i18n/i18n";
import type { CoinKind } from "../rules/rules";
import { useCoins } from "./useCoins";

interface ExchangeKinds {
  from: CoinKind;
  to: CoinKind;
}

const firstKinds: ExchangeKinds = { from: "copper", to: "bronze" };

function isCountWithin(count: number, maxCount: number): boolean {
  return Number.isInteger(count) && count >= 1 && count <= maxCount;
}

interface ExchangeDialogProps {
  memberId: string;
  available: Purse;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function ExchangeDialog({ memberId, available, open, onOpenChange }: ExchangeDialogProps) {
  const { t } = useI18n();
  const { coinItems } = useCoins();
  const { exchange } = useWalletCommands(memberId);
  const [kinds, setKinds] = useState(firstKinds);
  const [typedCount, setTypedCount] = useState<number>();
  const maxCount = available.count(kinds.from);
  const coinExchange = { ...kinds, giveCount: typedCount ?? maxCount };
  const countIsValid = isCountWithin(coinExchange.giveCount, maxCount);
  const changeKinds = (patch: Partial<ExchangeKinds>) => {
    setKinds((current) => ({ ...current, ...patch }));
    setTypedCount(undefined);
  };
  const changeOpen = (nextOpen: boolean) => {
    setTypedCount(undefined);
    onOpenChange(nextOpen);
  };
  const confirm = () => {
    exchange(coinExchange);
    changeOpen(false);
  };

  return (
    <Modal
      open={open}
      onOpenChange={changeOpen}
      title={t("exchange.title")}
      description={t("exchange.loss")}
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
    </Modal>
  );
}
