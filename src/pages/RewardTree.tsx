import { useCallback, useMemo } from "react";
import { Lock, PackageCheck } from "lucide-react";
import { TreeView } from "@levkobe/c7one-dev/graph";
import {
  isPurchasable,
  useItemsInView,
  useMemberAchievements,
  usePublications,
  useSpendCommands,
  useSpendRecords,
} from "../commands/commands";
import { useRows, type Member, type Reward } from "../data/data";
import { catalogEntries, emptyCategoryFilterOf, isEditableBy, isUnlocked, rewardPriceOf, rowById } from "../derived/derived";
import { useI18n } from "../i18n/i18n";
import { useCatalogLeafFilter, useCatalogTreeActions, useCatalogTreeAmounts, type CatalogNodeActions } from "./catalogTreeActions";
import type { CatalogView } from "./catalogView";
import { titledTreeNodes } from "./titledTreeNodes";
import { useNodeTone } from "../look/look";
import { statusLeafRimMarkers, type StatusLeaf } from "./pricedLeaf";
import { useCatalogMoving } from "./useCatalogMoving";
import { useCoins } from "./useCoins";

interface RewardTreeProps {
  purpose: "buy" | "edit";
  member: Member;
  view: CatalogView;
  onOpen: (reward: Reward) => void;
  nodeActions: CatalogNodeActions;
}

export function RewardTree({ purpose, member, view, onOpen, nodeActions }: RewardTreeProps) {
  const memberId = member.id;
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
  const moving = useCatalogMoving("rewards", rewardById);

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
    const leafOf = (reward: Reward): StatusLeaf => {
      const pricedLeaf = {
        value: reward.id,
        price: rewardPriceOf(reward),
        priceCap: reward.priceCap,
        status: publications.statusOf(reward),
        examples: reward.examples,
      };
      if (purpose === "buy" && !isUnlocked(reward, levelOfAchievement)) {
        return { ...pricedLeaf, label: lockedLabel(reward), icon: Lock, disabled: true };
      }
      const title = isPurchasable(reward, memberId)
        ? t("spend.cost", { amount: coins.price(pricedLeaf.price) })
        : t("item.notForSale");
      return { ...pricedLeaf, label: reward.name, title };
    };
    const offered = rewards.filter((reward) => !reward.archived);
    return catalogEntries(categories, "spend", offered, leafOf, t("category.uncategorized"), emptyCategoryFilterOf("show", memberId));
  }, [categories, rewards, achievements, levelOfAchievement, coins, t, publications, memberId, purpose]);

  const nodeTone = useNodeTone(rewardById, view.colorBy);
  const amounts = useCatalogTreeAmounts("delivered", t("spend.delivered"), PackageCheck);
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
    edit: { label: t("item.edit.rewards"), isAllowed: (reward) => isEditableBy(reward, member) },
    nodeActions,
  });

  const isShown = useCatalogLeafFilter(rewardById, view, "spend");

  return (
    <TreeView<StatusLeaf>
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
      rimMarkers={statusLeafRimMarkers}
      {...treeActions}
      {...moving}
      storageKey="reward-system:tree:rewards"
      slots={titledTreeNodes}
    />
  );
}
