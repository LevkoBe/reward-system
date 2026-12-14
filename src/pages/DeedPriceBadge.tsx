import { Badge } from "@levkobe/c7one-dev";
import type { Price } from "../rules/rules";
import { CoinDot } from "./CoinBadge";
import { usePriceLabel } from "./priceLabel";

export function DeedPriceBadge({ price }: { price: Price }) {
  const label = usePriceLabel(price);
  if (!label) return null;
  return (
    <Badge variant="neutral" role="img" title={label} aria-label={label} className="c7-center px-1">
      <CoinDot coin={price.coin} />
    </Badge>
  );
}
