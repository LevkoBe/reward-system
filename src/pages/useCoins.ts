import { useRows } from "../data/data";
import { Purse } from "../derived/derived";
import { useI18n } from "../i18n/i18n";
import { coinKinds, type Price } from "../rules/rules";

export function useCoins() {
  const { t, tn } = useI18n();
  const [settings] = useRows("settings");
  const price = ({ count, coin }: Price) => tn(`coin.${coin}`, count);
  const purse = (coins: Purse) => (coins.isEmpty() ? t("coin.none") : coins.prices().map(price).join(" · "));
  return {
    currency: settings?.currencyName ?? "",
    price,
    coinItems: coinKinds.map((coin) => ({ value: coin, label: t(`choice.coin.${coin}`) })),
    purse,
    worth: (copperValue: number) => purse(Purse.worth(copperValue)),
  };
}
