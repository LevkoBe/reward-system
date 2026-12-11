import { useState } from "react";
import {
  Box,
  Button,
  Collection,
  Item,
  Surface,
  Toast,
} from "@levkobe/c7one-dev";
import {
  useSpendCommands,
  useSpendRecords,
  type PlaceOrderResult,
} from "../commands/commands";
import { useRows, type Order, type Reward } from "../data/data";
import { rewardPriceOf, type Purse } from "../derived/derived";
import { useI18n } from "../i18n/i18n";
import { CategoryShadedItem } from "../look/look";
import { copperValueOfPrice } from "../rules/rules";
import { PurseBadges } from "./CoinBadge";
import { useCoins } from "./useCoins";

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
  | { kind: "shortfall"; shortfall: Purse }
  | { kind: "soldOut"; names: string };

function noticeOf(result: PlaceOrderResult): PlaceNotice {
  if (result.placed) return { kind: "placed" };
  if ("soldOut" in result)
    return {
      kind: "soldOut",
      names: result.soldOut.map((reward) => reward.name).join(", "),
    };
  return { kind: "shortfall", shortfall: result.shortfall };
}

interface ToastText {
  variant: "success" | "error";
  title: string;
  description: string;
}

function useNoticeText(): (notice: PlaceNotice) => ToastText {
  const { t } = useI18n();
  const coins = useCoins();
  return (notice) => {
    if (notice.kind === "shortfall")
      return {
        variant: "error",
        title: t("spend.shortfallTitle", { currency: coins.currency }),
        description: t("spend.shortfall", { amount: coins.purse(notice.shortfall) }),
      };
    if (notice.kind === "soldOut")
      return {
        variant: "error",
        title: t("spend.soldOutTitle"),
        description: t("spend.soldOut", { names: notice.names }),
      };
    return {
      variant: "success",
      title: t("spend.placedTitle"),
      description: t("spend.placedDescription"),
    };
  };
}

export function CartTab({ memberId }: { memberId: string }) {
  const { t } = useI18n();
  const coins = useCoins();
  const rewards = useRows("rewards");
  const records = useSpendRecords();
  const { placeOrder } = useSpendCommands();
  const [notice, setNotice] = useState<PlaceNotice>();
  const noticeText = useNoticeText();
  const lines = cartLinesOf(records.cartUnits(memberId), rewards);

  const place = () => setNotice(noticeOf(placeOrder(memberId)));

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
                trailing={
                  <Box flow="row" className="inline-flex c7-align gap-2">
                    <PurseBadges purse={records.cartTotal(memberId)} />
                    /
                    <PurseBadges purse={records.available(memberId)} />
                  </Box>
                }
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
              value={-copperValueOfPrice(rewardPriceOf(line.reward)) * line.count}
              description={t("spend.cost", { amount: coins.price(rewardPriceOf(line.reward)) })}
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
        {...(notice && noticeText(notice))}
      />
    </Box>
  );
}
