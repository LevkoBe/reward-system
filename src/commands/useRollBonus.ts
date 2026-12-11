import { useRows } from "../data/data";

export function useRollBonus(): number {
  const [settings] = useRows("settings");
  return settings?.rollBonus ?? 0;
}
