import { describe, expect, it } from "vitest";
import { noCoins, type DeedCoin } from "../../rules/rules";
import type { Deed } from "../../data/data";
import {
  balance,
  bankPriceLookupOf,
  dayWorkOf,
  deedEvents,
  deedPriceOf,
  claimPriceOf,
  earnRecordsOf,
  expectedPayOf,
  owedSponsorPayments,
  rowById,
  spendRecordsOf,
} from "../../derived/derived";
import { claim, reviewSubmission, setStepTicked, submit, submitLastActiveDay } from "../commands";
import { deedRow, memoryGroup } from "./memoryGroup";

const ann = "ann";
const threeSteps = ["Define", "Break down", "Complete"];
const fiveSteps = ["One", "Two", "Three", "Four", "Five"];
const monday = new Date(2026, 11, 7, 9);

function hoursLater(hours: number): Date {
  return new Date(monday.getTime() + hours * 60 * 60 * 1000);
}

function groupWithDeed(overrides: Partial<Deed> = {}) {
  const group = memoryGroup();
  const deed = deedRow({ name: "Read", ownerId: ann, repeat: "week", coin: "bronze", steps: threeSteps, ...overrides });
  const workAt = (now: Date) => dayWorkOf([deed], { memberId: ann, records: group.records(), now });
  const setTicked = (isTicked: boolean) => (stepIndex: number, at: Date) =>
    setStepTicked(group.tables, group.records(), ann, deed, deed.steps![stepIndex], isTicked, at.toISOString());
  const submitAt = (at: Date) => submit(group.tables, group.records(), ann, workAt(at), at.toISOString());
  const reviewLatest = (verdict: "approved" | "rejected", at: Date) =>
    reviewSubmission(group.tables, group.records(), group.submissions[group.submissions.length - 1], [deed], verdict, { at: at.toISOString() });
  return {
    group,
    deed,
    workAt,
    tick: setTicked(true),
    untick: setTicked(false),
    submitAt,
    reviewLatest,
    submitAndPay: (at: Date) => {
      const submissionCount = group.submissions.length;
      submitAt(at);
      if (group.submissions.length > submissionCount) reviewLatest("approved", at);
    },
    earned: () => balance(ann, group.ledger).copperValue(),
  };
}

describe("pay for partly done steps", () => {
  it.each<[string, DeedCoin, string[], number, number, string]>([
    ["2 of 3 bronze steps", "bronze", threeSteps, 2, 2, "copper"],
    ["2 of 5 bronze steps", "bronze", fiveSteps, 2, 1, "copper"],
    ["2 of 3 silver steps", "silver", threeSteps, 2, 2, "bronze"],
  ])("pays %s with the rounded share in the largest coin that fits", (_, coin, steps, tickCount, count, paidCoin) => {
    const { group, tick, submitAndPay } = groupWithDeed({ coin, steps });
    for (let step = 0; step < tickCount; step += 1) tick(step, hoursLater(step));
    submitAndPay(hoursLater(10));
    expect(balance(ann, group.ledger).prices()).toEqual([{ count, coin: paidCoin }]);
  });

  it("shows the share before the day is submitted", () => {
    const { tick, workAt } = groupWithDeed();
    tick(0, hoursLater(0));
    tick(1, hoursLater(1));
    expect(expectedPayOf(workAt(hoursLater(2))).prices()).toEqual([{ count: 2, coin: "copper" }]);
  });

  it("adds up to exactly the full price over several days", () => {
    const { tick, submitAndPay, earned, workAt } = groupWithDeed({ steps: fiveSteps });
    const earnedAfterEachDay = fiveSteps.map((_, step) => {
      tick(step, hoursLater(24 * step));
      submitAndPay(hoursLater(24 * step + 1));
      return earned();
    });
    expect(earnedAfterEachDay).toEqual([1, 1, 2, 2, 3]);
    expect(workAt(hoursLater(24 * 4 + 2)).partialShares).toEqual([]);
  });

  it("pays nothing again for a step that is unticked and ticked once more", () => {
    const { tick, untick, submitAndPay, earned } = groupWithDeed();
    tick(0, hoursLater(0));
    submitAndPay(hoursLater(1));
    untick(0, hoursLater(2));
    submitAndPay(hoursLater(3));
    tick(0, hoursLater(4));
    submitAndPay(hoursLater(5));
    expect(earned()).toBe(1);
  });

  it("takes back only the rest of the price when a finished deed is undone after a partial payment", () => {
    const { group, deed, tick, submitAndPay } = groupWithDeed();
    tick(0, hoursLater(0));
    tick(1, hoursLater(1));
    submitAndPay(hoursLater(2));
    tick(2, hoursLater(3));
    submitAndPay(hoursLater(4));
    claim(group.tables, group.records(), ann, deed, -1, hoursLater(5).toISOString());
    expect(claimPriceOf(group.claims[group.claims.length - 1], deedPriceOf(deed))).toEqual({ count: -1, coin: "copper" });
  });

  it("pays every extra completion in full", () => {
    const { group, deed, tick, submitAndPay, earned } = groupWithDeed();
    tick(0, hoursLater(0));
    submitAndPay(hoursLater(1));
    claim(group.tables, group.records(), ann, deed, 1, hoursLater(2).toISOString());
    claim(group.tables, group.records(), ann, deed, 1, hoursLater(3).toISOString());
    submitAndPay(hoursLater(4));
    expect(earned()).toBe(6);
  });

  it("asks for a declined share again only after another step", () => {
    const { tick, submitAt, reviewLatest, workAt, submitAndPay, earned } = groupWithDeed();
    tick(0, hoursLater(0));
    submitAt(hoursLater(1));
    reviewLatest("rejected", hoursLater(2));
    expect(workAt(hoursLater(3)).partialShares).toEqual([]);
    tick(1, hoursLater(4));
    submitAndPay(hoursLater(5));
    expect(earned()).toBe(2);
  });

  it("starts over in the deed's next period", () => {
    const { tick, submitAndPay, earned } = groupWithDeed({ repeat: "day" });
    tick(0, hoursLater(0));
    submitAndPay(hoursLater(1));
    tick(0, hoursLater(24));
    submitAndPay(hoursLater(25));
    expect(earned()).toBe(2);
  });

  it("names the share on its own line of the submission", () => {
    const { group, deed, tick, submitAt } = groupWithDeed();
    tick(0, hoursLater(0));
    tick(1, hoursLater(1));
    submitAt(hoursLater(2));
    const [line] = group.records().linesOf(group.submissions[0], rowById([deed]), bankPriceLookupOf([deed]));
    expect(line.partialShare).toBeCloseTo(2 / 3);
    expect(line.purse.prices()).toEqual([{ count: 2, coin: "copper" }]);
  });

  it("leaves out a deed nobody pays for", () => {
    const { tick, workAt } = groupWithDeed({ payer: "nobody" });
    tick(0, hoursLater(0));
    expect(workAt(hoursLater(1)).partialShares).toEqual([]);
  });
});

describe("a partly done deed at the end of its period", () => {
  it("isn't missed once a step is ticked", () => {
    const { deed, tick, workAt } = groupWithDeed({ repeat: "day" });
    expect(workAt(hoursLater(1)).missedDeeds).toEqual([deed]);
    tick(0, hoursLater(1));
    expect(workAt(hoursLater(2)).missedDeeds).toEqual([]);
  });

  it("gets its share when the day is submitted automatically, once", () => {
    const { group, deed, tick, reviewLatest, earned } = groupWithDeed({ repeat: "day" });
    tick(0, hoursLater(0));
    tick(1, hoursLater(1));
    submitLastActiveDay(group.tables, group.records(), ann, [deed], hoursLater(24));
    submitLastActiveDay(group.tables, group.records(), ann, [deed], hoursLater(48));
    expect(group.submissions).toHaveLength(1);
    reviewLatest("approved", hoursLater(49));
    expect(earned()).toBe(2);
  });
});

describe("a partial share is not a completion", () => {
  it("counts for no achievement, streak or bonus", () => {
    const { group, deed, tick, submitAt } = groupWithDeed({ starred: true });
    tick(0, hoursLater(0));
    submitAt(hoursLater(1));
    const starBonus = { roll: noCoins, star: { count: 1, coin: "gold" } } as const;
    reviewSubmission(group.tables, group.records(), group.submissions[0], [deed], "approved", { bonusPriceByKind: starBonus });
    expect(deedEvents(group.records().approvedCompletions(ann))).toEqual([]);
    expect(group.records().deedMetrics(deed, ann).completions).toBe(0);
    expect(group.ledger.map((entry) => entry.type)).toEqual(["earn"]);
  });
});

describe("a partial share another player pays for", () => {
  it("goes to that player and leaves the mentor's inbox alone", () => {
    const { group, deed, tick, submitAt } = groupWithDeed({ origin: "store", payer: "sponsor", sponsorId: "bob" });
    tick(0, hoursLater(0));
    tick(1, hoursLater(1));
    submitAt(hoursLater(2));
    expect(group.submissions).toEqual([]);

    const sponsorReviews = [{ id: "r", memberId: "bob", requestId: group.claims[0].id, verdict: "approved" as const, at: hoursLater(3).toISOString() }];
    const { claims, ledger, reviews, rolls, stepTicks, submissions } = group;
    const earnRecords = earnRecordsOf({ claims, ledger, reviews, sponsorReviews, rolls, stepTicks, submissions, fundedDeeds: [deed] });
    const spendRecords = spendRecordsOf({ orders: [], ledger, reviews, sponsorReviews, rewards: [], exchanges: [] });
    const owed = owedSponsorPayments({ earnRecords, spendRecords, deeds: [deed], rewards: [] });
    expect(owed.map(({ memberId, amount, coin }) => [memberId, amount, coin])).toEqual([
      [ann, 2, "copper"],
      ["bob", -2, "copper"],
    ]);
  });
});
