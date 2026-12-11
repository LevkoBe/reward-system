import { addDays } from "@levkobe/c7one-dev";
import type { Acceptance, LedgerEntry, Offer, Review } from "../data/data";
import type { OfferAnswer } from "../rules/rules";
import { ledgerAmountOf } from "./balance";
import type { OwedEntry } from "./owedEntry";
import { dateOfDayKey } from "./dateOfDayKey";
import { RequestLog } from "./RequestLog";
import { groupedBy, latestByAt } from "./rowMath";

export type OfferState = "open" | OfferAnswer | "settled";

export interface BetWin {
  betId: string;
  at: string;
}

export function isOpeningOffer(offer: Offer): boolean {
  return offer.replyToId === undefined;
}

function transferEntriesOf(offer: Offer): OwedEntry[] {
  const shared = {
    type: "transfer" as const,
    requestId: offer.id,
    note: offer.note,
  };
  return [
    {
      ...shared,
      memberId: offer.fromId,
      ...ledgerAmountOf({ count: -offer.amount, coin: offer.coin }),
      counterpartId: offer.toId,
    },
    {
      ...shared,
      memberId: offer.toId,
      ...ledgerAmountOf({ count: offer.amount, coin: offer.coin }),
      counterpartId: offer.fromId,
    },
  ];
}

export class OfferRecords {
  private readonly requests: RequestLog;
  private readonly acceptancesByOffer: Map<string, Acceptance[]>;
  private readonly repliesByOffer: Map<string, Offer[]>;

  constructor(
    readonly offers: readonly Offer[],
    acceptances: readonly Acceptance[],
    ledger: readonly LedgerEntry[],
    reviews: readonly Review[],
  ) {
    this.requests = new RequestLog(ledger, reviews);
    this.acceptancesByOffer = groupedBy(
      acceptances,
      (acceptance) => acceptance.offerId,
    );
    this.repliesByOffer = groupedBy(offers, (offer) => offer.replyToId);
  }

  stateOf(offer: Offer): OfferState {
    if (this.requests.hasEntry(offer.id)) return "settled";
    return this.answerOf(offer) ?? "open";
  }

  isAccepted(offer: Offer): boolean {
    const state = this.stateOf(offer);
    return state === "accepted" || state === "settled";
  }

  openOffersTo(memberId: string): Offer[] {
    return this.offers.filter(
      (offer) => offer.toId === memberId && this.stateOf(offer) === "open",
    );
  }

  openOffersFrom(memberId: string): Offer[] {
    return this.offers.filter(
      (offer) => offer.fromId === memberId && this.stateOf(offer) === "open",
    );
  }

  counterStakeOf(bet: Offer): Offer | undefined {
    return this.repliesOf(bet).find((reply) => reply.kind === "bet");
  }

  repaymentOf(loan: Offer): Offer | undefined {
    return this.repliesOf(loan).find(
      (reply) => reply.kind === "loan" && this.isAccepted(reply),
    );
  }

  isRepaymentSent(loan: Offer): boolean {
    return this.repliesOf(loan).some(
      (reply) => reply.kind === "loan" && this.stateOf(reply) === "open",
    );
  }

  winnerOf(bet: Offer): string | undefined {
    return this.requests.latestReview(bet.id)?.winnerId;
  }

  betsAwaitingWinner(): Offer[] {
    return this.openingBets().filter(
      (bet) => this.isStaked(bet) && this.winnerOf(bet) === undefined,
    );
  }

  openLoansOwedBy(memberId: string): Offer[] {
    return this.offers.filter(
      (offer) =>
        this.isOpeningLoan(offer) &&
        offer.toId === memberId &&
        this.isAccepted(offer) &&
        !this.repaymentOf(offer),
    );
  }

  overdueLoansOwedBy(memberId: string, now: Date): Offer[] {
    return this.openLoansOwedBy(memberId).filter(
      (loan) =>
        loan.dueAt !== undefined && addDays(dateOfDayKey(loan.dueAt), 1) <= now,
    );
  }

  betWinsOf(memberId: string): BetWin[] {
    return this.openingBets().flatMap((bet) => {
      const review = this.requests.latestReview(bet.id);
      return this.isStaked(bet) && review?.winnerId === memberId
        ? [{ betId: bet.id, at: review.at }]
        : [];
    });
  }

  owedTransfers(): OwedEntry[] {
    return this.payableOffers()
      .filter((offer) => !this.requests.hasEntry(offer.id))
      .flatMap(transferEntriesOf);
  }

  private payableOffers(): Offer[] {
    const plainOffers = this.offers.filter(
      (offer) => offer.kind !== "bet" && this.answerOf(offer) === "accepted",
    );
    return [
      ...plainOffers,
      ...this.openingBets().flatMap((bet) => this.losingStakeOf(bet) ?? []),
    ];
  }

  private losingStakeOf(bet: Offer): Offer | undefined {
    const winnerId = this.winnerOf(bet);
    const counterStake = this.counterStakeOf(bet);
    if (winnerId === undefined || !counterStake || !this.isStaked(bet))
      return undefined;
    return [bet, counterStake].find((stake) => stake.fromId !== winnerId);
  }

  private isStaked(bet: Offer): boolean {
    const counterStake = this.counterStakeOf(bet);
    return (
      this.isAccepted(bet) &&
      counterStake !== undefined &&
      this.isAccepted(counterStake)
    );
  }

  private openingBets(): Offer[] {
    return this.offers.filter(
      (offer) => offer.kind === "bet" && isOpeningOffer(offer),
    );
  }

  private isOpeningLoan(offer: Offer): boolean {
    return offer.kind === "loan" && isOpeningOffer(offer);
  }

  private repliesOf(offer: Offer): Offer[] {
    return this.repliesByOffer.get(offer.id) ?? [];
  }

  private answerOf(offer: Offer): OfferAnswer | undefined {
    const answers = (this.acceptancesByOffer.get(offer.id) ?? []).filter(
      (acceptance) => acceptance.memberId === offer.toId,
    );
    return latestByAt(answers)?.answer;
  }
}
