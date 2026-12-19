import { useState } from "react";
import { Minus, Plus, Trash2 } from "lucide-react";
import {
  Box,
  Button,
  Collection,
  IconButton,
  Item,
  Toast,
  Unit,
} from "@levkobe/c7one-dev";
import {
  useMemberAchievements,
  useSpendCommands,
  useSpendRecords,
  type PlaceOrderResult,
} from "../commands/commands";
import { useRows, type Order, type Reward } from "../data/data";
import { rewardPriceOf, type Purse } from "../derived/derived";
import { useI18n } from "../i18n/i18n";
import { CategoryTonedItem } from "../look/look";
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
  | { kind: "shortfall"; shortfall: Purse };

function noticeOf(result: PlaceOrderResult): PlaceNotice {
  if (result.placed) return { kind: "placed" };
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
    return {
      variant: "success",
      title: t("spend.placedTitle"),
      description: t("spend.placedDescription"),
    };
  };
}

function CartLineControls({ memberId, line }: { memberId: string; line: CartLine }) {
  const { t } = useI18n();
  const { addToCart, discardFromCart } = useSpendCommands();
  const memberAchievements = useMemberAchievements(memberId);
  const step = (delta: 1 | -1) => addToCart(memberId, line.reward, delta, (id) => memberAchievements.levelOf(id));
  return (
    <Box flow="row" className="inline-flex c7-align gap-1">
      <IconButton icon={Minus} label={t("spend.removeOne")} onClick={() => step(-1)} />
      <Unit as="span" className="min-w-6 text-center tabular-nums">
        {line.count}
      </Unit>
      <IconButton icon={Plus} label={t("spend.addOne")} onClick={() => step(1)} />
      <IconButton icon={Trash2} tone="error" label={t("spend.discard")} onClick={() => discardFromCart(memberId, line.reward.id)} />
    </Box>
  );
}

function CartTotal({ memberId }: { memberId: string }) {
  const { t } = useI18n();
  const records = useSpendRecords();
  return (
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
  );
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
      <Collection
        framed
        items={lines}
        keyExtractor={(line) => line.reward.id}
        emptyMessage={t("spend.cartEmpty")}
        renderItem={(line) => (
          <CategoryTonedItem
            categoryId={line.reward.categoryId}
            description={t("spend.cost", { amount: coins.price(rewardPriceOf(line.reward)) })}
            trailing={<CartLineControls memberId={memberId} line={line} />}
          >
            {line.reward.name}
          </CategoryTonedItem>
        )}
      />
      {lines.length > 0 && (
        <Box flow="row" width="fill" className="c7-align flex-wrap justify-between gap-4">
          <CartTotal memberId={memberId} />
          <Button onClick={place}>{t("spend.placeOrder")}</Button>
        </Box>
      )}
      <Toast
        open={notice !== undefined}
        onOpenChange={(open) => !open && setNotice(undefined)}
        {...(notice && noticeText(notice))}
      />
    </Box>
  );
}
