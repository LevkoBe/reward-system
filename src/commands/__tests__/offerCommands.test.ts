import { describe, expect, it } from "vitest";
import type { Achievement, NewRowIn, Offer } from "../../data/data";
import { lifetimeEarned, MemberAchievements } from "../../derived/derived";
import { answerOffer, nameWinner, repay, settle } from "../commands";
import { memoryGroup, nextTime } from "./memoryGroup";

type Group = ReturnType<typeof memoryGroup>;

function offer(group: Group, newOffer: Partial<NewRowIn<"offers">>): Offer {
  return group.tables.offers.insert({ fromId: "ann", toId: "bob", amount: 5, coin: "bronze", kind: "gift", ...newOffer });
}

function settleTransfers(group: Group): void {
  settle(group.tables, group.offerRecords().owedTransfers(), nextTime());
}

const transfersOf = (group: Group) => group.ledger.filter((entry) => entry.type === "transfer");

function stakedBet(group: Group): Offer {
  const bet = offer(group, { kind: "bet", amount: 4 });
  answerOffer(group.tables, bet, "accepted");
  const counterStake = group.offerRecords().counterStakeOf(bet);
  if (!counterStake) throw new Error("accepting a bet writes the counter-stake");
  answerOffer(group.tables, counterStake, "accepted");
  return bet;
}

describe("offers", () => {
  it("settle an accepted gift once into two transfer entries", () => {
    const group = memoryGroup();
    const gift = offer(group, { amount: 7 });
    answerOffer(group.tables, gift, "accepted");
    settleTransfers(group);
    settleTransfers(group);
    expect(transfersOf(group).map((entry) => [entry.memberId, entry.amount, entry.counterpartId])).toEqual([
      ["ann", -7, "bob"],
      ["bob", 7, "ann"],
    ]);
  });

  it("settle nothing for a declined offer", () => {
    const group = memoryGroup();
    answerOffer(group.tables, offer(group, {}), "declined");
    settleTransfers(group);
    expect(transfersOf(group)).toEqual([]);
  });

  it("settle nothing for an offer nobody answered", () => {
    const group = memoryGroup();
    offer(group, {});
    settleTransfers(group);
    expect(transfersOf(group)).toEqual([]);
  });

  it("leave lifetime earned unchanged", () => {
    const group = memoryGroup();
    group.tables.ledger.insert({ memberId: "ann", type: "earn", amount: 10, coin: "bronze", at: nextTime() });
    answerOffer(group.tables, offer(group, { amount: 6 }), "accepted");
    settleTransfers(group);
    expect(lifetimeEarned("ann", group.ledger).count("bronze")).toBe(10);
    expect(lifetimeEarned("bob", group.ledger).isEmpty()).toBe(true);
  });
});

describe("bets", () => {
  it("pay the stake only after the admin names a winner", () => {
    const group = memoryGroup();
    const bet = stakedBet(group);
    settleTransfers(group);
    expect(transfersOf(group)).toEqual([]);

    nameWinner(group.tables, bet, "bob", nextTime());
    settleTransfers(group);
    settleTransfers(group);
    expect(transfersOf(group).map((entry) => [entry.memberId, entry.amount])).toEqual([
      ["ann", -4],
      ["bob", 4],
    ]);
  });

  it("pay the challenger when the challenger wins", () => {
    const group = memoryGroup();
    nameWinner(group.tables, stakedBet(group), "ann", nextTime());
    settleTransfers(group);
    expect(transfersOf(group).map((entry) => [entry.memberId, entry.amount])).toEqual([
      ["bob", -4],
      ["ann", 4],
    ]);
  });

  it("pay nothing while the counter-stake waits for acceptance", () => {
    const group = memoryGroup();
    const bet = offer(group, { kind: "bet" });
    answerOffer(group.tables, bet, "accepted");
    nameWinner(group.tables, bet, "bob", nextTime());
    settleTransfers(group);
    expect(transfersOf(group)).toEqual([]);
  });

  it("raise the winner's Victor level", () => {
    const group = memoryGroup();
    nameWinner(group.tables, stakedBet(group), "bob", nextTime());
    const victor = { id: "victor", rule: { type: "betsWon", levels: [1, 3] } } as Achievement;
    const catalog = { categories: [], deeds: [], achievements: [victor] };
    const levelOf = (memberId: string) =>
      new MemberAchievements([], group.offerRecords().betWinsOf(memberId).length, catalog, [], new Date()).levelOf("victor");
    expect([levelOf("bob"), levelOf("ann")]).toEqual([1, 0]);
  });
});

describe("loans", () => {
  const dueDay = "2026-03-10";

  it("become overdue for the borrower at the end of the due day", () => {
    const group = memoryGroup();
    answerOffer(group.tables, offer(group, { kind: "loan", dueAt: dueDay }), "accepted");
    const overdueAt = (date: Date) => group.offerRecords().overdueLoansOwedBy("bob", date).length;
    expect(overdueAt(new Date(2026, 2, 10, 23, 59))).toBe(0);
    expect(overdueAt(new Date(2026, 2, 11, 0, 0))).toBe(1);
    expect(group.offerRecords().overdueLoansOwedBy("ann", new Date(2026, 2, 12))).toEqual([]);
  });

  it("stop being overdue once the lender accepts the repayment", () => {
    const group = memoryGroup();
    const loan = offer(group, { kind: "loan", dueAt: dueDay });
    answerOffer(group.tables, loan, "accepted");
    repay(group.tables, loan);
    const repayment = group.offers.find((candidate) => candidate.replyToId === loan.id);
    if (!repayment) throw new Error("repay writes an offer back");
    expect(group.offerRecords().openOffersTo("ann")).toEqual([repayment]);

    answerOffer(group.tables, repayment, "accepted");
    settleTransfers(group);
    expect(group.offerRecords().overdueLoansOwedBy("bob", new Date(2026, 2, 12))).toEqual([]);
    expect(transfersOf(group).map((entry) => [entry.memberId, entry.amount])).toEqual([
      ["ann", -5],
      ["bob", 5],
      ["bob", -5],
      ["ann", 5],
    ]);
  });
});
