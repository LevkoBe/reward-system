import { Badge } from "@levkobe/c7one-dev";
import { deedPriceOf, type ItemStatus } from "../derived/derived";
import type { CoinKind } from "../rules/rules";
import { usePriceMark } from "./priceMark";

export function DeedPriceBadge({ coin, status }: { coin: CoinKind; status: ItemStatus }) {
  const { label, tone, mark } = usePriceMark(deedPriceOf({ coin }), status);
  return (
    <Badge variant={tone} role="img" title={label} aria-label={label} className="c7-center px-1">
      {mark}
    </Badge>
  );
}
