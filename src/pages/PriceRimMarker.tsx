import { TreeNodeRimBadge } from "@levkobe/c7one-dev/graph";
import type { ItemStatus } from "../derived/derived";
import type { Price } from "../rules/rules";
import { usePriceMark } from "./priceMark";

export function PriceRimMarker({ price, status }: { price: Price; status: ItemStatus }) {
  const { label, tone, mark } = usePriceMark(price, status);
  return (
    <TreeNodeRimBadge variant={tone} role="img" title={label} aria-label={label}>
      {mark}
    </TreeNodeRimBadge>
  );
}
