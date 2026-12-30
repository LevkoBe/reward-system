import { describe, expect, it } from "vitest";
import type { Gift, NewRowIn } from "../../data/data";
import { lifetimeEarned } from "../../derived/derived";
import { answerGift, settle } from "../commands";
import { memoryGroup, nextTime } from "./memoryGroup";

type Group = ReturnType<typeof memoryGroup>;

function giftFromAnnToBob(group: Group, newGift: Partial<NewRowIn<"gifts">> = {}): Gift {
  return group.tables.gifts.insert({ fromId: "ann", toId: "bob", amount: 5, coin: "bronze", ...newGift });
}

function settleTransfers(group: Group): void {
  settle(group.tables, group.giftRecords().owedTransfers(), nextTime());
}

const transfersOf = (group: Group) => group.ledger.filter((entry) => entry.type === "transfer");

describe("gifts", () => {
  it("settle an accepted gift once into two transfer entries", () => {
    const group = memoryGroup();
    answerGift(group.tables, giftFromAnnToBob(group, { amount: 7 }), "accepted");
    settleTransfers(group);
    settleTransfers(group);
    expect(transfersOf(group).map((entry) => [entry.memberId, entry.amount, entry.counterpartId])).toEqual([
      ["ann", -7, "bob"],
      ["bob", 7, "ann"],
    ]);
  });

  it("settle nothing for a declined gift", () => {
    const group = memoryGroup();
    answerGift(group.tables, giftFromAnnToBob(group), "declined");
    settleTransfers(group);
    expect(transfersOf(group)).toEqual([]);
  });

  it("wait with the receiver and the giver until the receiver answers", () => {
    const group = memoryGroup();
    const gift = giftFromAnnToBob(group);
    settleTransfers(group);
    expect(transfersOf(group)).toEqual([]);
    expect(group.giftRecords().openGiftsTo("bob")).toEqual([gift]);
    expect(group.giftRecords().openGiftsFrom("ann")).toEqual([gift]);
    expect(group.giftRecords().openGiftsTo("ann")).toEqual([]);

    answerGift(group.tables, gift, "accepted");
    expect(group.giftRecords().openGiftsTo("bob")).toEqual([]);
    expect(group.giftRecords().openGiftsFrom("ann")).toEqual([]);
  });

  it("ignore an answer from anyone but the receiver", () => {
    const group = memoryGroup();
    const gift = giftFromAnnToBob(group);
    group.tables.giftAnswers.insert({ giftId: gift.id, memberId: "ann", answer: "accepted", at: nextTime() });
    settleTransfers(group);
    expect(transfersOf(group)).toEqual([]);
  });

  it("leave lifetime earned unchanged", () => {
    const group = memoryGroup();
    group.tables.ledger.insert({ memberId: "ann", type: "earn", amount: 10, coin: "bronze", at: nextTime() });
    answerGift(group.tables, giftFromAnnToBob(group, { amount: 6 }), "accepted");
    settleTransfers(group);
    expect(lifetimeEarned("ann", group.ledger).count("bronze")).toBe(10);
    expect(lifetimeEarned("bob", group.ledger).isEmpty()).toBe(true);
  });
});
