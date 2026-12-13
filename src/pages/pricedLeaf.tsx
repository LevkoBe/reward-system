import type { TreeLeaf } from "@levkobe/c7one-dev/graph";
import type { CatalogLeaf, ItemStatus } from "../derived/derived";
import type { Price } from "../rules/rules";
import { examplesRimMarkers } from "./ItemExamples";
import { PriceRimMarker } from "./PriceRimMarker";

export type PricedLeaf = CatalogLeaf & { price: Price; status: ItemStatus; examples?: readonly string[] };

export function pricedLeafRimMarkers(leaf: TreeLeaf<PricedLeaf>) {
  return [<PriceRimMarker key="price" price={leaf.price} status={leaf.status} />, ...examplesRimMarkers(leaf.examples)];
}
