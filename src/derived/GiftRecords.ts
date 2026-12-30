import type { Gift, GiftAnswerRow, LedgerEntry } from "../data/data";
import type { GiftAnswer } from "../rules/rules";
import { ledgerAmountOf } from "./balance";
import type { OwedEntry } from "./owedEntry";
import { groupedBy, latestByAt } from "./rowMath";

function transferEntriesOf(gift: Gift): OwedEntry[] {
  const shared = { type: "transfer" as const, requestId: gift.id, note: gift.note };
  return [
    { ...shared, memberId: gift.fromId, ...ledgerAmountOf({ count: -gift.amount, coin: gift.coin }), counterpartId: gift.toId },
    { ...shared, memberId: gift.toId, ...ledgerAmountOf({ count: gift.amount, coin: gift.coin }), counterpartId: gift.fromId },
  ];
}

export class GiftRecords {
  private readonly answersByGiftId: Map<string, GiftAnswerRow[]>;
  private readonly settledGiftIds: ReadonlySet<string | undefined>;

  constructor(
    private readonly gifts: readonly Gift[],
    answers: readonly GiftAnswerRow[],
    ledger: readonly LedgerEntry[],
  ) {
    this.answersByGiftId = groupedBy(answers, (answer) => answer.giftId);
    this.settledGiftIds = new Set(ledger.map((entry) => entry.requestId));
  }

  openGiftsTo(memberId: string): Gift[] {
    return this.gifts.filter((gift) => gift.toId === memberId && this.isOpen(gift));
  }

  openGiftsFrom(memberId: string): Gift[] {
    return this.gifts.filter((gift) => gift.fromId === memberId && this.isOpen(gift));
  }

  owedTransfers(): OwedEntry[] {
    return this.gifts
      .filter((gift) => this.answerOf(gift) === "accepted" && !this.settledGiftIds.has(gift.id))
      .flatMap(transferEntriesOf);
  }

  private isOpen(gift: Gift): boolean {
    return this.answerOf(gift) === undefined && !this.settledGiftIds.has(gift.id);
  }

  private answerOf(gift: Gift): GiftAnswer | undefined {
    const receiverAnswers = (this.answersByGiftId.get(gift.id) ?? []).filter((answer) => answer.memberId === gift.toId);
    return latestByAt(receiverAnswers)?.answer;
  }
}
