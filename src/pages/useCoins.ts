import { useRows } from "../data/data";
import { Purse } from "../derived/derived";
import { useI18n } from "../i18n/i18n";
import { coinKinds, deedCoins, type DeedCoin, type Price } from "../rules/rules";

export function useCoins() {
  const { t, tn } = useI18n();
  const [settings] = useRows("settings");
  const price = ({ count, coin }: Price) => (count === 0 ? t("coin.none") : tn(`coin.${coin}`, count));
  const coinItemsOf = (coins: readonly DeedCoin[]) =>
    coins.map((coin) => ({ value: coin, label: t(`choice.coin.${coin}`) }));
  const purse = (coins: Purse) => (coins.isEmpty() ? t("coin.none") : coins.prices().map(price).join(" · "));
  return {
    currency: settings?.currencyName ?? "",
    price,
    coinItems: coinItemsOf(coinKinds),
    deedCoinItems: coinItemsOf(deedCoins),
    purse,
    worth: (copperValue: number) => purse(Purse.worth(copperValue)),
  };
}
