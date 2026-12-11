import type { NewRowIn, Offer } from "../data/data";
import { isOpeningOffer } from "../derived/derived";
import type { OfferAnswer } from "../rules/rules";
import { now, type WriterOf } from "./writers";

export interface OfferTables {
  offers: Pick<WriterOf<"offers">, "insert">;
  acceptances: Pick<WriterOf<"acceptances">, "insert">;
  reviews: Pick<WriterOf<"reviews">, "insert">;
}

function replyTo(offer: Offer): NewRowIn<"offers"> {
  return {
    fromId: offer.toId,
    toId: offer.fromId,
    amount: offer.amount,
    coin: offer.coin,
    kind: offer.kind,
    replyToId: offer.id,
  };
}

function stakesBack(offer: Offer, answer: OfferAnswer): boolean {
  return answer === "accepted" && offer.kind === "bet" && isOpeningOffer(offer);
}

export function answerOffer(
  tables: OfferTables,
  offer: Offer,
  answer: OfferAnswer,
  at = now(),
): void {
  tables.acceptances.insert({
    offerId: offer.id,
    memberId: offer.toId,
    answer,
    at,
  });
  if (stakesBack(offer, answer)) tables.offers.insert(replyTo(offer));
}

export function repay(tables: OfferTables, loan: Offer): void {
  tables.offers.insert(replyTo(loan));
}

export function nameWinner(
  tables: OfferTables,
  bet: Offer,
  winnerId: string,
  at = now(),
): void {
  tables.reviews.insert({
    requestId: bet.id,
    verdict: "approved",
    winnerId,
    at,
  });
}
