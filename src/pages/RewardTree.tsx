import { useCallback, useMemo } from "react";
import { Lock } from "lucide-react";
import { TreeView, type TreeItem } from "@levkobe/c7one-dev/graph";
import {
  isPurchasable,
  useItemsInView,
  useMemberAchievements,
  useSpendCommands,
  useSpendRecords,
} from "../commands/commands";
import { useRows, type Reward } from "../data/data";
import {
  catalogEntries,
  isEditableBy,
  isSponsorshipUsedUp,
  isUnderCategory,
  isUnlocked,
  rewardPriceOf,
  type CatalogLeaf,
} from "../derived/derived";
import { useI18n } from "../i18n/i18n";
import { anyValue } from "./anyValue";
import { titledTreeNodes } from "./titledTreeNodes";
import { useNodeShade } from "../look/look";
import { SoldOutMarker } from "./SoldOutMarker";
import { useCoins } from "./useCoins";


export function RewardTree({
  memberId,
  categoryId,
  onOpen,
}: {
  memberId: string;
  categoryId: string;
  onOpen: (reward: Reward) => void;
}) {
  const { t } = useI18n();
  const coins = useCoins();
  const categories = useRows("categories");
  const rewards = useItemsInView("rewards", memberId);
  const achievements = useRows("achievements");
  const records = useSpendRecords();
  const { addToCart } = useSpendCommands();
  const memberAchievements = useMemberAchievements(memberId);
  const levelOfAchievement = useCallback(
    (achievementId: string) => memberAchievements.levelOf(achievementId),
    [memberAchievements],
  );
  const rewardById = useMemo(
    () => new Map(rewards.map((reward) => [reward.id, reward])),
    [rewards],
  );

  const items = useMemo(() => {
    const lockedLabel = (reward: Reward) =>
      t("spend.locked", {
        name: reward.name,
        achievement:
          achievements.find(
            (achievement) => achievement.id === reward.gateAchievementId,
          )?.name ?? "",
        level: reward.gateLevel ?? "",
      });
    const leafOf = (reward: Reward): CatalogLeaf =>
      isUnlocked(reward, levelOfAchievement)
        ? {
            value: reward.id,
            label: reward.name,
            title: isPurchasable(reward, memberId)
              ? t("spend.cost", { amount: coins.price(rewardPriceOf(reward)) })
              : t("item.notForSale"),
          }
        : {
            value: reward.id,
            label: lockedLabel(reward),
            icon: Lock,
            disabled: true,
          };
    const offered = rewards.filter(
      (reward) =>
        !reward.archived &&
        !isSponsorshipUsedUp(reward, memberId, {
          hasRoom: () => records.hasRoomFor(reward, memberId),
          hasRequested: () => records.hasOrdered(reward, memberId),
        }),
    );
    return catalogEntries(categories, "spend", offered, leafOf);
  }, [categories, rewards, achievements, levelOfAchievement, coins, t, records, memberId]);

  const nodeShade = useNodeShade(rewardById);

  const isShown = useCallback(
    (item: TreeItem<CatalogLeaf>) => {
      if ("items" in item || categoryId === anyValue) return true;
      const reward = rewardById.get(item.value);
      return (
        reward !== undefined &&
        isUnderCategory(reward.categoryId, categoryId, categories)
      );
    },
    [rewardById, categoryId, categories],
  );

  return (
    <TreeView<CatalogLeaf>
      items={items}
      filter={isShown}
      layout="vertical"
      leafAction="step"
      metrics={(leaf) =>
        records.rewardMetrics(rewardById.get(leaf.value)!, memberId)
      }
      nodeBackground={nodeShade}
      rimMarkers={(leaf) => {
        const reward = rewardById.get(leaf.value);
        return reward && !records.hasRoomFor(reward, memberId)
          ? [<SoldOutMarker key="soldOut" />]
          : [];
      }}
      onStep={(leaf, delta) => {
        const reward = rewardById.get(leaf.value);
        if (reward) addToCart(memberId, reward, delta, levelOfAchievement);
      }}
      nodeMenu={(item) => {
        const reward = "items" in item ? undefined : rewardById.get(item.value);
        return reward && isEditableBy(reward, memberId)
          ? [{ label: t("item.edit.rewards"), onSelect: () => onOpen(reward) }]
          : [];
      }}
      storageKey="reward-system:tree:rewards"
      slots={titledTreeNodes}
    />
  );
}
