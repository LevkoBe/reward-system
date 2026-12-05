import { useRows } from "../data/data";
import { useI18n } from "../i18n/i18n";

export function useCurrency() {
  const { t } = useI18n();
  const [settings] = useRows("settings");
  const currency = settings?.currencyName ?? "";
  return {
    currency,
    amount: (value: number) => t("money.amount", { amount: value, currency }),
  };
}
