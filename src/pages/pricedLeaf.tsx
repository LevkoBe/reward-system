import type { ReactNode } from "react";
import type { TreeLeaf } from "@levkobe/c7one-dev/graph";
import type { CatalogLeaf, DeedPayment, ItemStatus } from "../derived/derived";
import type { Price } from "../rules/rules";
import { textListRimMarkers, type ItemWithTextLists } from "./ItemTextLists";
import { PaymentRimMarker } from "./PaymentChip";
import { PriceCountRimMarker, PriceRimMarker } from "./PriceRimMarker";
import { StatusRimMarker } from "./StatusTag";

export type PricedLeaf = CatalogLeaf & ItemWithTextLists & { price: Price };
export type PaidLeaf = PricedLeaf & { payment: DeedPayment };
export type StatusLeaf = PricedLeaf & { status: ItemStatus };

function pricedLeafRimMarkers(leaf: TreeLeaf<PricedLeaf>, markersAfterPrice: ReactNode[]) {
  return [<PriceRimMarker key="price" price={leaf.price} />, ...markersAfterPrice, ...textListRimMarkers(leaf)];
}

export function paidLeafRimMarkers(leaf: TreeLeaf<PaidLeaf>) {
  return pricedLeafRimMarkers(leaf, [<PaymentRimMarker key="payment" payment={leaf.payment} />]);
}

export function statusLeafRimMarkers(leaf: TreeLeaf<StatusLeaf>) {
  const { status } = leaf;
  const statusMarkers = status === "public" ? [] : [<StatusRimMarker key="status" status={status} />];
  return pricedLeafRimMarkers(leaf, [<PriceCountRimMarker key="count" price={leaf.price} />, ...statusMarkers]);
}
