import type { TreeLeaf } from "@levkobe/c7one-dev/graph";
import type { CatalogLeaf, DeedPayment, ItemStatus } from "../derived/derived";
import type { Price } from "../rules/rules";
import { textListRimMarkers, type ItemWithTextLists } from "./ItemTextLists";
import { PaymentRimMarker } from "./PaymentChip";
import { PriceCapRimMarker, PriceCountRimMarker, PriceRimMarker } from "./PriceRimMarker";
import { starBonusRimMarkers } from "./StarBonusBadge";
import { StatusRimMarker } from "./StatusTag";

export type PricedLeaf = CatalogLeaf & ItemWithTextLists & { price: Price };
export type PaidLeaf = PricedLeaf & { payment: DeedPayment; isStarred: boolean };
export type StatusLeaf = PricedLeaf & { status: ItemStatus; priceCap?: number };

export function paidLeafRimMarkers(leaf: TreeLeaf<PaidLeaf>) {
  return [
    <PriceRimMarker key="price" price={leaf.price} />,
    <PaymentRimMarker key="payment" payment={leaf.payment} />,
    ...starBonusRimMarkers(leaf.isStarred),
    ...textListRimMarkers(leaf),
  ];
}

export function statusLeafRimMarkers(leaf: TreeLeaf<StatusLeaf>) {
  const { status } = leaf;
  const statusMarkers = status === "public" ? [] : [<StatusRimMarker key="status" status={status} />];
  const capMarkers = leaf.priceCap === undefined ? [] : [<PriceCapRimMarker key="priceCap" priceCap={leaf.priceCap} />];
  return [
    <PriceCountRimMarker key="price" price={leaf.price} />,
    ...capMarkers,
    ...statusMarkers,
    ...textListRimMarkers(leaf),
  ];
}
