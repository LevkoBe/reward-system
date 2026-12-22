import { useMemo } from "react";
import { useRows, type Settings } from "../data/data";
import { claimBonusKinds, type BonusPriceByKind, type ClaimBonusKind } from "../derived/derived";
import type { Price } from "../rules/rules";

function bonusPriceOf(settings: Settings | undefined, kind: ClaimBonusKind): Price {
  return { count: settings?.[`${kind}Bonus`] ?? 0, coin: settings?.[`${kind}BonusCoin`] ?? "bronze" };
}

export function useBonusPriceByKind(): BonusPriceByKind {
  const [settings] = useRows("settings");
  return useMemo(
    () => Object.fromEntries(claimBonusKinds.map((kind) => [kind, bonusPriceOf(settings, kind)])) as BonusPriceByKind,
    [settings],
  );
}
