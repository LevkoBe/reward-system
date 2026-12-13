import type { ReactNode } from "react";
import { CircleX, Hourglass, PencilLine, type LucideIcon } from "lucide-react";
import { Icon, type Tone } from "@levkobe/c7one-dev";
import type { ItemStatus } from "../derived/derived";
import { useI18n } from "../i18n/i18n";
import type { Price } from "../rules/rules";
import { CoinDot } from "./CoinBadge";
import { toneByStatus } from "./StatusTag";
import { useCoins } from "./useCoins";

const iconByStatus: Partial<Record<ItemStatus, LucideIcon>> = {
  draft: PencilLine,
  awaiting: Hourglass,
  declined: CircleX,
};

export interface PriceMark {
  label: string;
  tone: Tone;
  mark: ReactNode;
}

export function usePriceMark(price: Price, status: ItemStatus): PriceMark | undefined {
  const { t } = useI18n();
  const coins = useCoins();
  const hasPrice = price.count > 0;
  const statusIcon = iconByStatus[status];
  if (!hasPrice && !statusIcon) return undefined;
  const statusLabel = status === "public" ? undefined : t(`item.status.${status}`);
  const labelParts = [hasPrice ? coins.price(price) : undefined, statusLabel];
  return {
    label: labelParts.filter(Boolean).join(" · "),
    tone: status === "public" ? "neutral" : toneByStatus[status],
    mark: (
      <>
        {hasPrice && <CoinDot coin={price.coin} />}
        {statusIcon && <Icon icon={statusIcon} className="size-4" />}
      </>
    ),
  };
}
