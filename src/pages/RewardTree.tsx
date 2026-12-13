import { useCallback, useMemo } from "react";
import { Lock } from "lucide-react";
import { TreeView } from "@levkobe/c7one-dev/graph";
import {
  isPurchasable,
  useItemsInView,
  useMemberAchievements,
  usePublications,
  useSpendCommands,
  useSpendRecords,
} from "../commands/commands";
import { useRows, type Reward } from "../data/data";
import { catalogEntries, isEditableBy, isUnlocked, rewardPriceOf, rowById } from "../derived/derived";
import { useI18n } from "../i18n/i18n";
import { anyValue } from "./anyValue";
import type { CategoryEditorSubject } from "./CategoryEditorDialog";
import { useCatalogTreeActions, useCatalogTreeAmounts, useCategoryLeafFilter } from "./catalogTreeActions";
import { titledTreeNodes } from "./titledTreeNodes";
import { useNodeTone } from "../look/look";
import { pricedLeafRimMarkers, type PricedLeaf } from "./pricedLeaf";
import { useCoins } from "./useCoins";

interface RewardTreeProps {
  purpose: "buy" | "edit";
  memberId: string;
  categoryId: string;
  onOpen: (reward: Reward) => void;
  onCategoryEdit: (subject: CategoryEditorSubject) => void;
}

export function RewardTree({ purpose, memberId, categoryId, onOpen, onCategoryEdit }: RewardTreeProps) {
  const { t } = useI18n();
  const coins = useCoins();
  const categories = useRows("categories");
  const rewards = useItemsInView("rewards", memberId);
  const achievements = useRows("achievements");
  const records = useSpendRecords();
  const publications = usePublications();
  const { addToCart } = useSpendCommands();
  const memberAchievements = useMemberAchievements(memberId);
  const levelOfAchievement = useCallback(
    (achievementId: string) => memberAchievements.levelOf(achievementId),
    [memberAchievements],
  );
  const rewardById = useMemo(() => rowById(rewards), [rewards]);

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
    const leafOf = (reward: Reward): PricedLeaf => {
      const pricedLeaf = {
        value: reward.id,
        price: rewardPriceOf(reward),
        status: publications.statusOf(reward),
        examples: reward.examples,
      };
      if (!isUnlocked(reward, levelOfAchievement)) {
        return { ...pricedLeaf, label: lockedLabel(reward), icon: Lock, disabled: true };
      }
      const title = isPurchasable(reward, memberId)
        ? t("spend.cost", { amount: coins.price(pricedLeaf.price) })
        : t("item.notForSale");
      return { ...pricedLeaf, label: reward.name, title };
    };
    const offered = rewards.filter((reward) => !reward.archived);
    return catalogEntries(categories, "spend", offered, leafOf, t("category.uncategorized"));
  }, [categories, rewards, achievements, levelOfAchievement, coins, t, publications, memberId]);

  const nodeTone = useNodeTone(rewardById);
  const amounts = useCatalogTreeAmounts("delivered", t("spend.delivered"));
  const treeActions = useCatalogTreeActions<Reward>({
    rowById: rewardById,
    open: onOpen,
    step:
      purpose === "buy"
        ? {
            apply: (reward, delta) => addToCart(memberId, reward, delta, levelOfAchievement),
            upLabel: t("spend.addOne"),
            downLabel: t("spend.removeOne"),
          }
        : undefined,
    edit: { label: t("item.edit.rewards"), isAllowed: (reward) => isEditableBy(reward, memberId) },
    onCategoryEdit,
  });

  const pickedCategoryIds = useMemo(() => (categoryId === anyValue ? [] : [categoryId]), [categoryId]);
  const isShown = useCategoryLeafFilter(rewardById, pickedCategoryIds, "spend");

  return (
    <TreeView<PricedLeaf>
      items={items}
      filter={isShown}
      layout="vertical"
      leafAction={purpose === "buy" ? "step" : "select"}
      canSwitchLeafAction={purpose === "buy"}
      amounts={amounts}
      metrics={(leaf) =>
        records.rewardMetrics(rewardById.get(leaf.value)!, memberId)
      }
      nodeTone={nodeTone}
      rimMarkers={pricedLeafRimMarkers}
      {...treeActions}
      storageKey="reward-system:tree:rewards"
      slots={titledTreeNodes}
    />
  );
}
