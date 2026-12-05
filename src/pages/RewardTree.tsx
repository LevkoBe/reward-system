import { useMemo } from "react";
import { Lock } from "lucide-react";
import { TreeView } from "@levkobe/c7one-dev/graph";
import { useSpendCommands, useSpendRecords } from "../commands/commands";
import { useRows, type Reward } from "../data/data";
import { catalogEntries, isUnlocked, type CatalogLeaf } from "../derived/derived";
import { useI18n } from "../i18n/i18n";
import { titledTreeNodes } from "./titledTreeNodes";
import { useCurrency } from "./useCurrency";

export function RewardTree({ memberId }: { memberId: string }) {
  const { t } = useI18n();
  const { currency } = useCurrency();
  const categories = useRows("categories");
  const rewards = useRows("rewards");
  const achievements = useRows("achievements");
  const records = useSpendRecords();
  const { addToCart } = useSpendCommands();
  const rewardById = useMemo(() => new Map(rewards.map((reward) => [reward.id, reward])), [rewards]);

  const items = useMemo(() => {
    const lockedLabel = (reward: Reward) =>
      t("spend.locked", {
        name: reward.name,
        achievement: achievements.find((achievement) => achievement.id === reward.gateAchievementId)?.name ?? "",
        level: reward.gateLevel ?? "",
      });
    const leafOf = (reward: Reward): CatalogLeaf =>
      isUnlocked(reward)
        ? { value: reward.id, label: reward.name, title: t("spend.cost", { amount: reward.cost, currency }) }
        : { value: reward.id, label: lockedLabel(reward), icon: Lock, disabled: true };
    const offered = rewards.filter((reward) => !reward.archived);
    return catalogEntries(categories, "spend", offered, leafOf);
  }, [categories, rewards, achievements, currency, t]);

  return (
    <TreeView<CatalogLeaf>
      items={items}
      layout="tidy"
      leafAction="step"
      metrics={(leaf) => records.rewardMetrics(rewardById.get(leaf.value)!, memberId)}
      onStep={(leaf, delta) => {
        const reward = rewardById.get(leaf.value);
        if (reward) addToCart(memberId, reward, delta);
      }}
      storageKey="reward-system:tree:rewards"
      slots={titledTreeNodes}
    />
  );
}
