import { useMemo } from "react";
import { useTable, type Offer } from "../data/data";
import type { OfferAnswer } from "../rules/rules";
import { answerOffer, nameWinner, repay } from "./offerCommands";

export function useOfferCommands() {
  const offers = useTable("offers");
  const acceptances = useTable("acceptances");
  const reviews = useTable("reviews");
  const tables = useMemo(
    () => ({ offers, acceptances, reviews }),
    [offers, acceptances, reviews],
  );
  return {
    answerOffer: (offer: Offer, answer: OfferAnswer) =>
      answerOffer(tables, offer, answer),
    repay: (loan: Offer) => repay(tables, loan),
    nameWinner: (bet: Offer, winnerId: string) =>
      nameWinner(tables, bet, winnerId),
  };
}
