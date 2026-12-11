import { useMemo } from "react";
import { Box, Button, Collection } from "@levkobe/c7one-dev";
import { useSpendCommands, useSpendRecords } from "../commands/commands";
import { useRows } from "../data/data";
import { rewardPriceOf } from "../derived/derived";
import { useI18n } from "../i18n/i18n";
import { CategoryShadedItem } from "../look/look";
import { copperValueOfPrice } from "../rules/rules";

const openStates = new Set(["placed", "approved"] as const);

export function OrdersTab({ memberId }: { memberId: string }) {
  const { t } = useI18n();
  const rewards = useRows("rewards");
  const rewardById = useMemo(
    () => new Map(rewards.map((reward) => [reward.id, reward])),
    [rewards],
  );
  const records = useSpendRecords();
  const { withdraw } = useSpendCommands();
  const open = records.unitsInStates(openStates, memberId);
  return (
    <Box flow="column" width="fill" className="gap-4 p-6">
      <Collection
        framed
        items={open}
        keyExtractor={(order) => order.id}
        emptyMessage={t("spend.ordersEmpty")}
        renderItem={(order) => {
          const state = records.orderState(order);
          const reward = rewardById.get(order.rewardId);
          return (
            <CategoryShadedItem
              categoryId={reward?.categoryId}
              value={reward ? -copperValueOfPrice(rewardPriceOf(reward)) : 0}
              description={
                state === "approved"
                  ? t("spend.state.approved")
                  : t("spend.state.placed")
              }
              trailing={
                state === "placed" && (
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => withdraw(order)}
                  >
                    {t("spend.withdraw")}
                  </Button>
                )
              }
            >
              {reward?.name}
            </CategoryShadedItem>
          );
        }}
      />
    </Box>
  );
}
