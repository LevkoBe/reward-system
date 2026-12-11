import type { Offer } from "../data/data";
import { dateOfDayKey, isOpeningOffer } from "../derived/derived";
import { useI18n } from "../i18n/i18n";
import type { OfferKind } from "../rules/rules";
import { useCoins } from "./useCoins";
import { useMemberNameById } from "./useMemberNameById";

type OfferTopic = OfferKind | "betReply" | "loanReply";

function topicOf(offer: Offer): OfferTopic {
  if (isOpeningOffer(offer)) return offer.kind;
  return offer.kind === "bet" ? "betReply" : "loanReply";
}

export function useOfferText() {
  const { t, locale } = useI18n();
  const coins = useCoins();
  const amount = (offer: Offer) => coins.price({ count: offer.amount, coin: offer.coin });
  const memberNameById = useMemberNameById();
  const nameOf = (memberId: string) => memberNameById.get(memberId) ?? "";
  const dueDateOf = (offer: Offer) =>
    offer.dueAt && dateOfDayKey(offer.dueAt).toLocaleDateString(locale);
  return {
    nameOf,
    incoming: (offer: Offer) =>
      t(`offers.incoming.${topicOf(offer)}`, {
        name: nameOf(offer.fromId),
        amount: amount(offer),
      }),
    outgoing: (offer: Offer) =>
      t("offers.outgoing", {
        kind: t(`choice.kind.${offer.kind}`),
        name: nameOf(offer.toId),
        amount: amount(offer),
      }),
    details: (offer: Offer) =>
      [
        offer.note,
        offer.dueAt && t("offers.due", { date: dueDateOf(offer) ?? "" }),
      ]
        .filter(Boolean)
        .join(" · "),
    loan: (loan: Offer) =>
      t("offers.loan", {
        name: nameOf(loan.fromId),
        amount: amount(loan),
      }),
    bet: (bet: Offer) =>
      t("offers.bet", {
        first: nameOf(bet.fromId),
        second: nameOf(bet.toId),
        amount: amount(bet),
      }),
  };
}
