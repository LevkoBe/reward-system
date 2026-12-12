import type { ReactNode } from "react";
import { CircleX, Hourglass, PencilLine, type LucideIcon } from "lucide-react";
import { Badge, Icon, type Tone } from "@levkobe/c7one-dev";
import { deedPriceOf, type ItemStatus } from "../derived/derived";
import { useI18n } from "../i18n/i18n";
import type { CoinKind } from "../rules/rules";
import { CoinDot } from "./CoinBadge";
import { toneByStatus } from "./StatusTag";
import { useCoins } from "./useCoins";

type PricedStatus = "public" | "sponsored";

const iconByStatus: Record<Exclude<ItemStatus, PricedStatus>, LucideIcon> = {
  draft: PencilLine,
  awaiting: Hourglass,
  declined: CircleX,
};

export interface DeedPriceMark {
  label: string;
  tone: Tone;
  mark: ReactNode;
}

export function useDeedPriceMark(coin: CoinKind, status: ItemStatus): DeedPriceMark {
  const { t } = useI18n();
  const coins = useCoins();
  const price = coins.price(deedPriceOf({ coin }));
  if (status === "public") return { label: price, tone: "neutral", mark: <CoinDot coin={coin} /> };
  if (status === "sponsored") {
    return { label: `${price} · ${t("item.status.sponsored")}`, tone: toneByStatus.sponsored, mark: <CoinDot coin={coin} /> };
  }
  return {
    label: t(`item.status.${status}`),
    tone: toneByStatus[status],
    mark: <Icon icon={iconByStatus[status]} className="size-4" />,
  };
}

export function DeedPriceBadge({ coin, status }: { coin: CoinKind; status: ItemStatus }) {
  const { label, tone, mark } = useDeedPriceMark(coin, status);
  return (
    <Badge variant={tone} role="img" title={label} aria-label={label} className="c7-center px-1">
      {mark}
    </Badge>
  );
}
