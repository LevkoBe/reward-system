import type { ReactNode } from "react";
import { CircleX, Hourglass, PencilLine, type LucideIcon } from "lucide-react";
import { Icon, type Tone } from "@levkobe/c7one-dev";
import type { ItemStatus } from "../derived/derived";
import { useI18n } from "../i18n/i18n";
import type { Price } from "../rules/rules";
import { CoinDot } from "./CoinBadge";
import { toneByStatus } from "./StatusTag";
import { useCoins } from "./useCoins";

type PricedStatus = "public" | "sponsored";

const iconByStatus: Record<Exclude<ItemStatus, PricedStatus>, LucideIcon> = {
  draft: PencilLine,
  awaiting: Hourglass,
  declined: CircleX,
};

export interface PriceMark {
  label: string;
  tone: Tone;
  mark: ReactNode;
}

export function usePriceMark(price: Price, status: ItemStatus): PriceMark {
  const { t } = useI18n();
  const coins = useCoins();
  const priceText = coins.price(price);
  if (status === "public") return { label: priceText, tone: "neutral", mark: <CoinDot coin={price.coin} /> };
  if (status === "sponsored") {
    return { label: `${priceText} · ${t("item.status.sponsored")}`, tone: toneByStatus.sponsored, mark: <CoinDot coin={price.coin} /> };
  }
  return {
    label: t(`item.status.${status}`),
    tone: toneByStatus[status],
    mark: <Icon icon={iconByStatus[status]} className="size-4" />,
  };
}
