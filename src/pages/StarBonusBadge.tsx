import { Gift } from "lucide-react";
import { Box } from "@levkobe/c7one-dev";
import { useBonusPriceByKind } from "../commands/commands";
import { useI18n } from "../i18n/i18n";
import type { Price } from "../rules/rules";
import { CoinBadge } from "./CoinBadge";
import { IconBadge } from "./IconBadge";
import { IconRimBadge } from "./IconRimBadge";
import { usePriceLabel } from "./priceLabel";

function useStarBonusLabel(starBonus: Price): string {
  const { t } = useI18n();
  const amount = usePriceLabel(starBonus);
  return amount === undefined ? t("deed.starred") : t("deed.starBonus", { amount });
}

export function StarBonusBadge() {
  const starBonus = useBonusPriceByKind().star;
  const label = useStarBonusLabel(starBonus);
  return (
    <Box as="span" flow="row" data-star-bonus="" className="inline-flex items-center gap-1">
      <IconBadge icon={Gift} label={label} variant="accent" />
      {starBonus.count > 0 && <CoinBadge price={starBonus} title={label} />}
    </Box>
  );
}

function StarBonusRimMarker() {
  const label = useStarBonusLabel(useBonusPriceByKind().star);
  return <IconRimBadge icon={Gift} label={label} variant="accent" />;
}

export function starBonusRimMarkers(isStarred: boolean) {
  return isStarred ? [<StarBonusRimMarker key="starBonus" />] : [];
}
