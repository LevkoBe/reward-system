import type { Gift } from "../data/data";
import type { GiftAnswer } from "../rules/rules";
import { now, type WriterOf } from "./writers";

export interface GiftTables {
  giftAnswers: Pick<WriterOf<"giftAnswers">, "insert">;
}

export function answerGift(tables: GiftTables, gift: Gift, answer: GiftAnswer, at = now()): void {
  tables.giftAnswers.insert({ giftId: gift.id, memberId: gift.toId, answer, at });
}
