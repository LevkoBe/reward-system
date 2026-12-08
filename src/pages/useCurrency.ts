import { useRows } from "../data/data";
import { useI18n } from "../i18n/i18n";

export function useCurrency() {
  const { t } = useI18n();
  const [settings] = useRows("settings");
  const currency = settings?.currencyName ?? "";
  const moneyName = settings?.moneyName ?? "";
  return {
    currency,
    amount: (value: number) => t("money.amount", { amount: value, currency }),
    approximateMoney: (value: number) =>
      t("ideas.approximately", {
        money: value * (settings?.exchangeRate ?? 0),
        moneyName,
      }),
  };
}
