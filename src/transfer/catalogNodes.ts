import type { TransferContent, TransferNode } from "@levkobe/c7one-dev";
import { contentOf, type ItemRow } from "../commands/commands";
import type { Achievement, Category, Deed, Reward } from "../data/data";
import { byOrder, placedCategoryIds } from "../derived/derived";
import type { Side } from "../rules/rules";

export interface FileItem {
  content: Record<string, unknown>;
  gateAchievementName?: string;
}

interface FileCategoryContent {
  icon?: string;
  color?: string;
  items: FileItem[];
}

export interface FileCategory extends FileCategoryContent {
  path: string[];
}

const uncategorizedName = "";

function fileItemOf(item: Deed | Reward | Achievement): FileItem {
  const { categoryId: _categoryId, gateAchievementId: _gateAchievementId, order: _order, ...content } = contentOf(item as ItemRow);
  return { content };
}

function fileRewardOf(reward: Reward, achievements: readonly Achievement[]): FileItem {
  const gateAchievementName = achievements.find(({ id }) => id === reward.gateAchievementId)?.name;
  return { ...fileItemOf(reward), gateAchievementName };
}

interface CategoryNodeSource<Item> {
  categories: readonly Category[];
  side: Side;
  items: readonly Item[];
  toFileItem: (item: Item) => FileItem;
  uncategorizedLabel: string;
}

function categoryNodesOf<Item extends Deed | Reward>({
  categories,
  side,
  items,
  toFileItem,
  uncategorizedLabel,
}: CategoryNodeSource<Item>): TransferNode[] {
  const fileItemsWhere = (isIncluded: (item: Item) => boolean) => byOrder(items.filter(isIncluded)).map(toFileItem);
  const nodesUnder = (parentId: string | undefined): TransferNode[] =>
    byOrder(categories.filter((category) => category.side === side && category.parentId === parentId)).flatMap(
      ({ id, name, icon, color }) => {
        const nodes = nodesUnder(id);
        const fileItems = fileItemsWhere((item) => item.categoryId === id);
        if (fileItems.length === 0 && nodes.length === 0) return [];
        const content: FileCategoryContent = { icon, color, items: fileItems };
        return [{ name, label: name, count: fileItems.length, content, nodes }];
      },
    );
  const placedIds = placedCategoryIds(categories, side);
  const uncategorized = fileItemsWhere(({ categoryId }) => categoryId === undefined || !placedIds.has(categoryId));
  const uncategorizedNode = {
    name: uncategorizedName,
    label: uncategorizedLabel,
    count: uncategorized.length,
    content: { items: uncategorized } satisfies FileCategoryContent,
  };
  return [...nodesUnder(undefined), ...(uncategorized.length > 0 ? [uncategorizedNode] : [])];
}

function contentWithNodes(nodes: TransferNode[]): TransferContent | undefined {
  return nodes.length > 0 ? { nodes } : undefined;
}

export function deedNodesOf(
  deeds: readonly Deed[],
  categories: readonly Category[],
  uncategorizedLabel: string,
): TransferContent | undefined {
  return contentWithNodes(
    categoryNodesOf({ categories, side: "earn", items: deeds, toFileItem: fileItemOf, uncategorizedLabel }),
  );
}

export function rewardNodesOf(
  rewards: readonly Reward[],
  categories: readonly Category[],
  achievements: readonly Achievement[],
  uncategorizedLabel: string,
): TransferContent | undefined {
  const toFileItem = (reward: Reward) => fileRewardOf(reward, achievements);
  return contentWithNodes(categoryNodesOf({ categories, side: "spend", items: rewards, toFileItem, uncategorizedLabel }));
}

export function achievementItemsOf(achievements: readonly Achievement[]): TransferContent | undefined {
  if (achievements.length === 0) return undefined;
  return { count: achievements.length, content: achievements.map(fileItemOf) };
}

export function fileCategoriesOf(nodes: readonly TransferNode[] = [], parentPath: readonly string[] = []): FileCategory[] {
  return nodes.flatMap(({ name, content, nodes: childNodes }) => {
    const path = name === uncategorizedName ? [...parentPath] : [...parentPath, name];
    return [{ ...(content as FileCategoryContent), path }, ...fileCategoriesOf(childNodes, path)];
  });
}
