import { useTable, type Gift } from "../data/data";
import type { GiftAnswer } from "../rules/rules";
import { answerGift } from "./giftCommands";

export function useGiftCommands() {
  const giftAnswers = useTable("giftAnswers");
  return {
    answerGift: (gift: Gift, answer: GiftAnswer) => answerGift({ giftAnswers }, gift, answer),
  };
}
