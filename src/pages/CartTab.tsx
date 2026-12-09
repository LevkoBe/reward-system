import { useState } from "react";
import {
  Box,
  Button,
  Collection,
  Item,
  Surface,
  Toast,
} from "@levkobe/c7one-dev";
import { useSpendCommands, useSpendRecords } from "../commands/commands";
import { useRows, type Order, type Reward } from "../data/data";
import { useI18n } from "../i18n/i18n";
import { CategoryShadedItem } from "../look/look";
import { useCurrency } from "./useCurrency";

interface CartLine {
  reward: Reward;
  count: number;
}

function cartLinesOf(
  units: readonly Order[],
  rewards: readonly Reward[],
): CartLine[] {
  return rewards
    .map((reward) => ({
      reward,
      count: units.filter((unit) => unit.rewardId === reward.id).length,
    }))
    .filter((line) => line.count > 0);
}

type PlaceNotice =
  | { kind: "placed" }
  | { kind: "shortfall"; shortfall: number };

export function CartTab({ memberId }: { memberId: string }) {
  const { t } = useI18n();
  const { amount, currency } = useCurrency();
  const rewards = useRows("rewards");
  const records = useSpendRecords();
  const { placeOrder } = useSpendCommands();
  const [notice, setNotice] = useState<PlaceNotice>();
  const lines = cartLinesOf(records.cartUnits(memberId), rewards);

  const place = () => {
    const result = placeOrder(memberId);
    setNotice(
      result.placed
        ? { kind: "placed" }
        : { kind: "shortfall", shortfall: result.shortfall },
    );
  };

  return (
    <Box flow="column" width="fill" className="gap-4 p-6">
      <Surface
        elevated
        title={t("spend.cart")}
        footer={
          lines.length > 0 && (
            <Box
              flow="row"
              width="fill"
              className="c7-align justify-between gap-4"
            >
              <Item
                trailing={`${amount(records.cartTotal(memberId))} / ${amount(records.available(memberId))}`}
              >
                {t("spend.total")}
              </Item>
              <Button onClick={place}>{t("spend.placeOrder")}</Button>
            </Box>
          )
        }
      >
        <Collection
          items={lines}
          keyExtractor={(line) => line.reward.id}
          emptyMessage={t("spend.cartEmpty")}
          renderItem={(line) => (
            <CategoryShadedItem
              categoryId={line.reward.categoryId}
              value={-line.reward.cost * line.count}
              description={t("spend.cost", {
                amount: line.reward.cost,
                currency,
              })}
              trailing={t("spend.units", { count: line.count })}
            >
              {line.reward.name}
            </CategoryShadedItem>
          )}
        />
      </Surface>
      <Toast
        open={notice !== undefined}
        onOpenChange={(open) => !open && setNotice(undefined)}
        variant={notice?.kind === "shortfall" ? "error" : "success"}
        title={
          notice?.kind === "shortfall"
            ? t("spend.shortfallTitle", { currency })
            : t("spend.placedTitle")
        }
        description={
          notice?.kind === "shortfall"
            ? t("spend.shortfall", { amount: notice.shortfall, currency })
            : t("spend.placedDescription")
        }
      />
    </Box>
  );
}
