import { Box, Input, Select } from "@levkobe/c7one-dev";
import { deedCoinOf, deedPriceOf } from "../derived/derived";
import { useI18n } from "../i18n/i18n";
import type { CoinKind, DeedCoin, Price } from "../rules/rules";
import { useCoins } from "./useCoins";

interface PriceInputProps {
  price: Price;
  hasCount: boolean;
  onPriceChange: (price: Price) => void;
}

function CountedPriceInput({ price, onPriceChange }: Omit<PriceInputProps, "hasCount">) {
  const { t } = useI18n();
  const { coinItems } = useCoins();
  return (
    <Box flow="row" className="inline-flex c7-align gap-2">
      <Input
        type="number"
        min={0}
        width={20}
        aria-label={t("inbox.price")}
        value={price.count}
        onChange={(event) => onPriceChange({ ...price, count: Number(event.target.value) })}
      />
      <Select
        aria-label={t("field.deeds.coin")}
        items={coinItems}
        value={price.coin}
        onSelect={(coin) => onPriceChange({ ...price, coin: coin as CoinKind })}
      />
    </Box>
  );
}

function DeedPriceInput({ price, onPriceChange }: Omit<PriceInputProps, "hasCount">) {
  const { t } = useI18n();
  const { deedCoinItems } = useCoins();
  return (
    <Select
      aria-label={t("field.deeds.coin")}
      items={deedCoinItems}
      value={deedCoinOf(price)}
      onSelect={(coin) => onPriceChange(deedPriceOf({ coin: coin as DeedCoin }))}
    />
  );
}

export function PriceInput({ hasCount, ...inputProps }: PriceInputProps) {
  return hasCount ? <CountedPriceInput {...inputProps} /> : <DeedPriceInput {...inputProps} />;
}
