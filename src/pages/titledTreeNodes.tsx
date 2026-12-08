import {
  TreeNodeCircle,
  TreeNodeRow,
  type TreeNodeProps,
  type TreeViewSlots,
} from "@levkobe/c7one-dev/graph";
import type { CatalogLeaf } from "../derived/derived";

function withLeafTitle({ item, actionProps }: TreeNodeProps<CatalogLeaf>) {
  const title = "title" in item ? item.title : undefined;
  return { ...actionProps, title };
}

export function TitledCircle(props: TreeNodeProps<CatalogLeaf>) {
  return <TreeNodeCircle {...props} actionProps={withLeafTitle(props)} />;
}

export function TitledRow(props: TreeNodeProps<CatalogLeaf>) {
  return <TreeNodeRow {...props} actionProps={withLeafTitle(props)} />;
}

export const titledTreeNodes: Partial<TreeViewSlots<CatalogLeaf>> = {
  circle: TitledCircle,
  row: TitledRow,
};
