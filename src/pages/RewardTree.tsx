import { useCallback, useMemo } from "react";
import { Lock } from "lucide-react";
import { TreeView, type TreeItem, type TreeLeaf, type TreeViewSlots } from "@levkobe/c7one-dev/graph";
import {
  isPurchasable,
  useItemsInView,
  useMemberAchievements,
  usePublications,
  useSpendCommands,
  useSpendRecords,
} from "../commands/commands";
import { useRows, type Reward } from "../data/data";
import {
  catalogEntries,
  isEditableBy,
  isUnlocked,
  pickedCategoryFilter,
  rewardPriceOf,
  type CatalogLeaf,
  type ItemStatus,
} from "../derived/derived";
import { useI18n } from "../i18n/i18n";
import { anyValue } from "./anyValue";
import type { CategoryEditorSubject } from "./CategoryEditorDialog";
import { useCatalogTreeActions, useCatalogTreeAmounts } from "./catalogTreeActions";
import { TitledCircle, TitledRow } from "./titledTreeNodes";
import { useNodeTone } from "../look/look";
import type { Price } from "../rules/rules";
import { examplesRimMarkers } from "./ItemExamples";
import { PriceRimMarker } from "./PriceRimMarker";
import { useCoins } from "./useCoins";

type RewardLeaf = CatalogLeaf & { price: Price; status: ItemStatus; examples?: readonly string[] };

const rewardTreeNodes: Partial<TreeViewSlots<RewardLeaf>> = { circle: TitledCircle, row: TitledRow };

function rewardRimMarkers(leaf: TreeLeaf<RewardLeaf>) {
  return [<PriceRimMarker key="price" price={leaf.price} status={leaf.status} />, ...examplesRimMarkers(leaf.examples)];
}

interface RewardTreeProps {
  memberId: string;
  categoryId: string;
  onOpen: (reward: Reward) => void;
  onCategoryEdit: (subject: CategoryEditorSubject) => void;
}

export function RewardTree({ memberId, categoryId, onOpen, onCategoryEdit }: RewardTreeProps) {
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
    const leafOf = (reward: Reward): RewardLeaf => {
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
    step: (reward, delta) => addToCart(memberId, reward, delta, levelOfAchievement),
    open: onOpen,
    canEdit: (reward) => isEditableBy(reward, memberId),
    labels: { stepUp: t("spend.addOne"), stepDown: t("spend.removeOne"), edit: t("item.edit.rewards") },
    onCategoryEdit,
  });

  const isInPickedCategory = useMemo(
    () => pickedCategoryFilter(categoryId === anyValue ? [] : [categoryId], categories, "spend"),
    [categoryId, categories],
  );
  const isShown = useCallback(
    (item: TreeItem<RewardLeaf>) => {
      if ("items" in item) return true;
      const reward = rewardById.get(item.value);
      return reward !== undefined && isInPickedCategory(reward.categoryId);
    },
    [rewardById, isInPickedCategory],
  );

  return (
    <TreeView<RewardLeaf>
      items={items}
      filter={isShown}
      layout="vertical"
      leafAction="step"
      canSwitchLeafAction
      amounts={amounts}
      metrics={(leaf) =>
        records.rewardMetrics(rewardById.get(leaf.value)!, memberId)
      }
      nodeTone={nodeTone}
      rimMarkers={rewardRimMarkers}
      {...treeActions}
      storageKey="reward-system:tree:rewards"
      slots={rewardTreeNodes}
    />
  );
}
