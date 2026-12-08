import { Box, Collection, Item } from "@levkobe/c7one-dev";
import { useSpendRecords } from "../commands/commands";
import { useRows } from "../data/data";
import { useI18n } from "../i18n/i18n";
import { useCurrency } from "./useCurrency";

const deliveredState = new Set(["delivered"] as const);

export function RecentTab({ memberId }: { memberId: string }) {
  const { t, locale } = useI18n();
  const { amount } = useCurrency();
  const rewards = useRows("rewards");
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
          const reward = rewards.find(
            (candidate) => candidate.id === order.rewardId,
          );
          return (
            <Item
              description={t("spend.deliveredOn", {
                date: new Date(deliveredAt(order.id)).toLocaleString(locale),
              })}
              trailing={reward && amount(reward.cost)}
            >
              {reward?.name}
            </Item>
          );
        }}
      />
    </Box>
  );
}
