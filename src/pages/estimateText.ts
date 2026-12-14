import { durationText } from "@levkobe/c7one-dev/data";
import type { Deed } from "../data/data";
import { useI18n } from "../i18n/i18n";

export function estimateTextOf({ estimate }: Pick<Deed, "estimate">, locale: string): string | undefined {
  return estimate === undefined ? undefined : durationText(estimate, locale);
}

export function useEstimateText(deed: Pick<Deed, "estimate">): string | undefined {
  const { locale } = useI18n();
  return estimateTextOf(deed, locale);
}
