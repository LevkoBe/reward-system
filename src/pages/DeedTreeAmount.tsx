import { TreeNodeAmount, type TreeAmountProps } from "@levkobe/c7one-dev/graph";
import { coinCountOf } from "../rules/rules";
import type { DeedLeaf } from "./deedRimMarkers";
import { TreeCoinAmount } from "./TreeCoinAmount";

export function DeedTreeAmount(props: TreeAmountProps<DeedLeaf>) {
  const { kind, amount, item } = props;
  if (kind !== "pending" || "items" in item) return <TreeCoinAmount {...props} />;
  return <TreeNodeAmount {...props} amount={coinCountOf(amount, item.coin)} />;
}
