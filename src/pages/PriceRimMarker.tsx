import { TreeNodeRimBadge } from "@levkobe/c7one-dev/graph";
import type { ItemStatus } from "../derived/derived";
import type { Price } from "../rules/rules";
import { usePriceMark } from "./priceMark";

export function PriceRimMarker({ price, status }: { price: Price; status: ItemStatus }) {
  const priceMark = usePriceMark(price, status);
  if (!priceMark) return null;
  return (
    <TreeNodeRimBadge variant={priceMark.tone} role="img" title={priceMark.label} aria-label={priceMark.label}>
      {priceMark.mark}
    </TreeNodeRimBadge>
  );
}
