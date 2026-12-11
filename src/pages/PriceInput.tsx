import { Box, Input, Select } from "@levkobe/c7one-dev";
import { useI18n } from "../i18n/i18n";
import type { CoinKind, Price } from "../rules/rules";
import { useCoins } from "./useCoins";

interface PriceInputProps {
  price: Price;
  hasCount: boolean;
  onPriceChange: (price: Price) => void;
}

export function PriceInput({ price, hasCount, onPriceChange }: PriceInputProps) {
  const { t } = useI18n();
  const { coinItems } = useCoins();
  return (
    <Box flow="row" className="inline-flex c7-align gap-2">
      {hasCount && (
        <Input
          type="number"
          min={0}
          width={20}
          aria-label={t("inbox.price")}
          value={price.count}
          onChange={(event) => onPriceChange({ ...price, count: Number(event.target.value) })}
        />
      )}
      <Select
        aria-label={t("field.deeds.coin")}
        items={coinItems}
        value={price.coin}
        onSelect={(coin) => onPriceChange({ ...price, coin: coin as CoinKind })}
      />
    </Box>
  );
}
