import { Badge } from "@levkobe/c7one-dev";
import type { ItemStatus } from "../derived/derived";
import type { Price } from "../rules/rules";
import { usePriceMark } from "./priceMark";

export function DeedPriceBadge({ price, status }: { price: Price; status: ItemStatus }) {
  const priceMark = usePriceMark(price, status);
  if (!priceMark) return null;
  return (
    <Badge variant={priceMark.tone} role="img" title={priceMark.label} aria-label={priceMark.label} className="c7-center gap-0.5 px-1">
      {priceMark.mark}
    </Badge>
  );
}
