import { useMemo } from "react";
import { Box, Collection } from "@levkobe/c7one-dev";
import { useSpendRecords } from "../commands/commands";
import { useRows } from "../data/data";
import { useI18n } from "../i18n/i18n";
import { CategoryShadedItem } from "../look/look";
import { useCurrency } from "./useCurrency";

const deliveredState = new Set(["delivered"] as const);

export function RecentTab({ memberId }: { memberId: string }) {
  const { t, locale } = useI18n();
  const { amount } = useCurrency();
  const rewards = useRows("rewards");
  const rewardById = useMemo(
    () => new Map(rewards.map((reward) => [reward.id, reward])),
    [rewards],
  );
  const ledger = useRows("ledger");
  const records = useSpendRecords();
  const deliveredAt = (orderId: string) =>
    ledger.find((entry) => entry.requestId === orderId)?.at ?? "";
  const delivered = records
    .unitsInStates(deliveredState, memberId)
    .sort((first, second) =>
      deliveredAt(second.id).localeCompare(deliveredAt(first.id)),
    );
  return (
    <Box flow="column" width="fill" className="gap-4 p-6">
      <Collection
        framed
        items={delivered}
        keyExtractor={(order) => order.id}
        emptyMessage={t("spend.recentEmpty")}
        renderItem={(order) => {
          const reward = rewardById.get(order.rewardId);
          return (
            <CategoryShadedItem
              categoryId={reward?.categoryId}
              value={-(reward?.cost ?? 0)}
              description={t("spend.deliveredOn", {
                date: new Date(deliveredAt(order.id)).toLocaleString(locale),
              })}
              trailing={reward && amount(reward.cost)}
            >
              {reward?.name}
            </CategoryShadedItem>
          );
        }}
      />
    </Box>
  );
}
