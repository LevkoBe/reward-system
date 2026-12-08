import { Box, Button, Collection, Item } from "@levkobe/c7one-dev";
import { useSpendCommands, useSpendRecords } from "../commands/commands";
import { useRows } from "../data/data";
import { useI18n } from "../i18n/i18n";

const openStates = new Set(["placed", "approved"] as const);

export function OrdersTab({ memberId }: { memberId: string }) {
  const { t } = useI18n();
  const rewards = useRows("rewards");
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
          return (
            <Item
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
              {rewards.find((reward) => reward.id === order.rewardId)?.name}
            </Item>
          );
        }}
      />
    </Box>
  );
}
