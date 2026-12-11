import { useRows } from "../data/data";
import type { Price } from "../rules/rules";

export function useRollBonus(): Price {
  const [settings] = useRows("settings");
  return { count: settings?.rollBonus ?? 0, coin: settings?.rollBonusCoin ?? "bronze" };
}
