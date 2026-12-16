import type { ComponentProps } from "react";
import { TreeNodeRimBadge } from "@levkobe/c7one-dev/graph";
import type { Price } from "../rules/rules";
import { CoinDot } from "./CoinBadge";
import { usePriceLabel } from "./priceLabel";

type PriceBadgeProps = ComponentProps<typeof TreeNodeRimBadge> & { price: Price };

function PriceBadge({ price, ...badgeProps }: PriceBadgeProps) {
  const label = usePriceLabel(price);
  if (!label) return null;
  return <TreeNodeRimBadge variant="neutral" title={label} aria-label={label} {...badgeProps} />;
}

export function PriceRimMarker({ price }: { price: Price }) {
  return (
    <PriceBadge price={price} role="img">
      <CoinDot coin={price.coin} />
    </PriceBadge>
  );
}

export function PriceCountRimMarker({ price }: { price: Price }) {
  return (
    <PriceBadge price={price} data-price-count="">
      {price.count}
    </PriceBadge>
  );
}
