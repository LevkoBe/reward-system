import { TreeNodeRimBadge } from "@levkobe/c7one-dev/graph";
import type { Price } from "../rules/rules";
import { CoinDot } from "./CoinBadge";
import { usePriceLabel } from "./priceLabel";

export function PriceRimMarker({ price }: { price: Price }) {
  const label = usePriceLabel(price);
  if (!label) return null;
  return (
    <TreeNodeRimBadge variant="neutral" role="img" title={label} aria-label={label}>
      <CoinDot coin={price.coin} />
    </TreeNodeRimBadge>
  );
}
