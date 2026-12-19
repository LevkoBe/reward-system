import { TreeNodeRimBadge, TreeNodeRimQuantity } from "@levkobe/c7one-dev/graph";
import type { Price } from "../rules/rules";
import { CoinDot } from "./CoinBadge";
import { usePriceLabel } from "./priceLabel";
import { useCoins } from "./useCoins";

export function PriceRimMarker({ price }: { price: Price }) {
  const label = usePriceLabel(price);
  if (!label) return null;
  return (
    <TreeNodeRimBadge variant="neutral" role="img" title={label} aria-label={label}>
      <CoinDot coin={price.coin} />
    </TreeNodeRimBadge>
  );
}

export function PriceCountRimMarker({ price }: { price: Price }) {
  const label = usePriceLabel(price);
  if (!label) return null;
  return (
    <TreeNodeRimQuantity
      variant="neutral"
      title={label}
      aria-label={label}
      data-price-count=""
      amount={price.count}
      unit={<CoinDot coin={price.coin} diameter="10px" />}
    />
  );
}

export function PriceCapRimMarker({ priceCap }: { priceCap: number }) {
  const coins = useCoins();
  const label = coins.priceCap(priceCap);
  return (
    <TreeNodeRimQuantity variant="neutral" title={label} aria-label={label} data-price-cap="" amount={priceCap} unit={coins.money} />
  );
}
