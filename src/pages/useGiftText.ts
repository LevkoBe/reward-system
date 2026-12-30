import type { Gift } from "../data/data";
import { useI18n } from "../i18n/i18n";
import { useCoins } from "./useCoins";
import { useMemberNameById } from "./useMemberNameById";

export function useGiftText() {
  const { t } = useI18n();
  const coins = useCoins();
  const memberNameById = useMemberNameById();
  const nameOf = (memberId: string) => memberNameById.get(memberId) ?? "";
  const amountOf = (gift: Gift) => coins.price({ count: gift.amount, coin: gift.coin });
  return {
    incoming: (gift: Gift) => t("gifts.incoming", { name: nameOf(gift.fromId), amount: amountOf(gift) }),
    outgoing: (gift: Gift) => t("gifts.outgoing", { name: nameOf(gift.toId), amount: amountOf(gift) }),
  };
}
