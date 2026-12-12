import {
  TreeNodeCircle,
  TreeNodeRow,
  type TreeNodeProps,
  type TreeViewSlots,
} from "@levkobe/c7one-dev/graph";
import type { CatalogLeaf } from "../derived/derived";
import { TreeCoinAmount } from "./TreeCoinAmount";

type MaybeFinishedLeaf = CatalogLeaf & { isFinished?: boolean };

const finishedLeafStyle = { opacity: 0.5 };

function withLeafTitle({ item, actionProps }: TreeNodeProps<MaybeFinishedLeaf>) {
  const isLeaf = !("items" in item);
  const isFinished = isLeaf && item.isFinished === true;
  return {
    ...actionProps,
    title: isLeaf ? item.title : undefined,
    "data-leaf-finished": isFinished || undefined,
    style: isFinished ? finishedLeafStyle : undefined,
  };
}

export function TitledCircle(props: TreeNodeProps<MaybeFinishedLeaf>) {
  return <TreeNodeCircle {...props} actionProps={withLeafTitle(props)} />;
}

export function TitledRow(props: TreeNodeProps<MaybeFinishedLeaf>) {
  return <TreeNodeRow {...props} actionProps={withLeafTitle(props)} />;
}

export const titledTreeNodes: Partial<TreeViewSlots<CatalogLeaf>> = {
  circle: TitledCircle,
  row: TitledRow,
  amount: TreeCoinAmount,
};
