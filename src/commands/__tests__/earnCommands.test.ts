import { describe, expect, it } from "vitest";
import { balance, bankPriceLookupOf, dayWorkOf, rowById } from "../../derived/derived";
import { claim, miss, roll, skip, submit, submitLastActiveDay, unmiss, unskip } from "../commands";
import { noCoins } from "../../rules/rules";
import { deedRow, memoryGroup, nextTime, noDayWork } from "./memoryGroup";

const ann = "ann";
const bob = "bob";

function pendingOf(group: ReturnType<typeof memoryGroup>, deed: ReturnType<typeof deedRow>, memberId = ann) {
  return group.records().deedMetrics(deed, memberId).pending;
}

describe("claim — a step cancels the opposite pending unit before adding one", () => {
  it("+1 then −1 leaves nothing pending", () => {
    const group = memoryGroup();
    const deed = deedRow();
    claim(group.tables, group.records(), ann, deed, 1, nextTime());
    claim(group.tables, group.records(), ann, deed, -1, nextTime());
    expect(group.claims).toHaveLength(0);
    expect(pendingOf(group, deed)).toBe(0);
  });

  it("−1 then +1 leaves nothing pending", () => {
    const group = memoryGroup();
    const deed = deedRow();
    claim(group.tables, group.records(), ann, deed, -1, nextTime());
    claim(group.tables, group.records(), ann, deed, 1, nextTime());
    expect(group.claims).toHaveLength(0);
  });

  it("three +1 and one −1 leave two units pending", () => {
    const group = memoryGroup();
    const deed = deedRow({ coin: "silver" });
    for (let step = 0; step < 3; step++) claim(group.tables, group.records(), ann, deed, 1, nextTime());
    claim(group.tables, group.records(), ann, deed, -1, nextTime());
    expect(pendingOf(group, deed)).toBe(2);
  });

  it("−1 cancels only this member's units", () => {
    const group = memoryGroup();
    const deed = deedRow();
    claim(group.tables, group.records(), bob, deed, 1, nextTime());
    claim(group.tables, group.records(), ann, deed, -1, nextTime());
    expect(pendingOf(group, deed, bob)).toBe(1);
    expect(pendingOf(group, deed, ann)).toBe(-1);
  });

  it("−1 with nothing pending records a negative unit that never takes coins from the balance", () => {
    const group = memoryGroup();
    const deed = deedRow({ coin: "gold" });
    claim(group.tables, group.records(), ann, deed, 1, nextTime());
    group.reviewBatch(ann, [deed], "approved");
    claim(group.tables, group.records(), ann, deed, -1, nextTime());
    expect(group.claims[1].sign).toBe(-1);
    group.reviewBatch(ann, [deed], "approved");
    expect(balance(ann, group.ledger).prices()).toEqual([{ count: 1, coin: "gold" }]);
    expect(group.records().deedMetrics(deed, ann)).toMatchObject({ pending: 0, completions: 0 });
  });
});

describe("a submitted batch", () => {
  it("pays its net once when approved, and its claims stop being pending", () => {
    const group = memoryGroup();
    const deed = deedRow({ coin: "gold" });
    claim(group.tables, group.records(), ann, deed, 1, nextTime());
    claim(group.tables, group.records(), ann, deed, 1, nextTime());
    group.reviewBatch(ann, [deed], "approved");
    expect(group.ledger).toMatchObject([{ memberId: ann, type: "earn", amount: 2, coin: "gold", requestId: group.submissions[0].id }]);
    expect(group.records().claimState(group.claims[0])).toBe("approved");
    expect(pendingOf(group, deed)).toBe(0);
  });

  it("never reaches the ledger when rejected, and leaves nothing pending", () => {
    const group = memoryGroup();
    const deed = deedRow();
    claim(group.tables, group.records(), ann, deed, 1, nextTime());
    group.reviewBatch(ann, [deed], "rejected");
    expect(pendingOf(group, deed)).toBe(0);
    expect(group.ledger).toHaveLength(0);
  });

  it("keeps its claims when a −1 comes after it", () => {
    const group = memoryGroup();
    const deed = deedRow();
    claim(group.tables, group.records(), ann, deed, 1, nextTime());
    submit(group.tables, group.records(), ann, noDayWork, nextTime());
    claim(group.tables, group.records(), ann, deed, -1, nextTime());
    expect(group.claims.map((unit) => unit.sign)).toEqual([1, -1]);
  });

  it("pays the fair net of its coins, breaking a coin to cover a debt", () => {
    const group = memoryGroup();
    const silverDeed = deedRow({ coin: "silver" });
    const bronzeDeed = deedRow({ coin: "bronze" });
    for (let step = 0; step < 2; step++) claim(group.tables, group.records(), ann, silverDeed, 1, nextTime());
    for (let step = 0; step < 3; step++) claim(group.tables, group.records(), ann, bronzeDeed, -1, nextTime());
    group.reviewBatch(ann, [silverDeed, bronzeDeed], "approved");
    expect(balance(ann, group.ledger).prices()).toEqual([{ count: 1, coin: "silver" }]);
  });

  it("pays nothing when its debts outweigh its gains, and the next batch starts clean", () => {
    const group = memoryGroup();
    const deed = deedRow({ coin: "silver" });
    claim(group.tables, group.records(), ann, deed, -1, nextTime());
    group.reviewBatch(ann, [deed], "approved");
    claim(group.tables, group.records(), ann, deed, 1, nextTime());
    group.reviewBatch(ann, [deed], "approved");
    expect(balance(ann, group.ledger).prices()).toEqual([{ count: 1, coin: "silver" }]);
  });
});

describe("a submission reviewed deed by deed", () => {
  function twoDeedDay() {
    const group = memoryGroup();
    const read = deedRow({ id: "read", name: "Read", coin: "silver" });
    const run = deedRow({ id: "run", name: "Run", coin: "gold" });
    claim(group.tables, group.records(), ann, read, 1, nextTime());
    claim(group.tables, group.records(), ann, run, 1, nextTime());
    const runLine = { claims: group.claims.filter((row) => row.deedId === run.id), note: "Not today" };
    return { group, read, run, runLine };
  }

  it("pays only the lines the mentor kept, and keeps the decline's note on its line", () => {
    const { group, read, run, runLine } = twoDeedDay();
    group.reviewBatch(ann, [read, run], "approved", { declinedLines: [runLine] });
    expect(balance(ann, group.ledger).prices()).toEqual([{ count: 1, coin: "silver" }]);
    const lines = group.records().linesOf(group.submissions[0], rowById([read, run]), bankPriceLookupOf([read, run]));
    expect(lines.map((line) => [line.deed?.name, line.isDeclined, line.note])).toEqual([
      ["Read", false, undefined],
      ["Run", true, "Not today"],
    ]);
  });

  it("does not count a declined deed as done, but counts the paid one", () => {
    const { group, read, run, runLine } = twoDeedDay();
    group.reviewBatch(ann, [read, run], "approved", { declinedLines: [runLine] });
    expect(group.records().deedMetrics(run, ann).completions).toBe(0);
    expect(group.records().deedMetrics(read, ann).completions).toBe(1);
    expect(group.records().payoutOf(group.submissions[0], bankPriceLookupOf([read, run])).prices()).toEqual([{ count: 1, coin: "silver" }]);
  });

  it("pays no roll bonus for a declined rolled deed", () => {
    const group = memoryGroup();
    const deed = deedRow({ coin: "silver" });
    roll(group.tables, group.records(), ann, [deed], () => 0, nextTime());
    claim(group.tables, group.records(), ann, deed, 1, nextTime());
    const declinedLines = [{ claims: [group.claims[0]] }];
    group.reviewBatch(ann, [deed], "approved", { bonusPriceByKind: { roll: { count: 2, coin: "copper" }, star: noCoins }, declinedLines });
    expect(group.ledger).toHaveLength(0);
  });

  it("still rejects every line when the whole submission is rejected", () => {
    const { group, read, run } = twoDeedDay();
    group.reviewBatch(ann, [read, run], "rejected");
    expect(group.ledger).toHaveLength(0);
    expect(group.claims.map((row) => group.records().claimState(row))).toEqual(["rejected", "rejected"]);
  });
});

describe("submitting a day", () => {
  const morning = new Date(2026, 11, 8, 9);
  const evening = new Date(2026, 11, 8, 20);
  const nextMorning = new Date(2026, 11, 9, 9);

  function dayGroup() {
    const group = memoryGroup();
    const daily = deedRow({ coin: "bronze", repeat: "day", ownerId: ann });
    const weekly = deedRow({ coin: "silver", repeat: "week", ownerId: ann });
    const workOn = (now: Date) => dayWorkOf([daily, weekly], { memberId: ann, records: group.records(), now });
    const atStake = (now: Date) => workOn(now).missedDeeds;
    return { group, daily, weekly, workOn, atStake };
  }

  it("charges a miss for each deed due today and left open", () => {
    const { group, daily, workOn, atStake } = dayGroup();
    expect(atStake(morning)).toEqual([daily]);
    submit(group.tables, group.records(), ann, workOn(morning), morning.toISOString());
    expect(group.claims.map((row) => [row.cause, row.sign])).toEqual([["miss", -1]]);
    expect(group.submissions).toHaveLength(1);
    expect(group.records().pendingPurse(ann, bankPriceLookupOf([daily])).isEmpty()).toBe(true);
  });

  it("starts a new batch after a mid-day submit, without charging today's stake again", () => {
    const { group, daily, workOn, atStake } = dayGroup();
    submit(group.tables, group.records(), ann, workOn(morning), morning.toISOString());
    expect(atStake(evening)).toEqual([]);
    claim(group.tables, group.records(), ann, daily, 1, evening.toISOString());
    expect(group.records().unsubmittedClaims(ann).map((row) => row.cause)).toEqual(["step"]);
    expect(group.records().paidClaimsOf(group.submissions[0]).map((row) => row.cause)).toEqual(["miss"]);
  });

  it("does not charge a deed that was done or skipped", () => {
    const { group, daily, atStake } = dayGroup();
    claim(group.tables, group.records(), ann, daily, 1, morning.toISOString());
    expect(atStake(evening)).toEqual([]);
    const skipGroup = dayGroup();
    skip(skipGroup.group.tables, ann, skipGroup.daily, morning.toISOString());
    expect(skipGroup.atStake(evening)).toEqual([]);
  });

  it("lowers Pending by a deed marked missed, and does not charge it again on submit", () => {
    const { group, daily, workOn, atStake } = dayGroup();
    miss(group.tables, ann, daily, morning.toISOString());
    expect(group.records().pendingPurse(ann, bankPriceLookupOf([daily])).prices()).toEqual([{ count: -1, coin: "bronze" }]);
    expect(atStake(evening)).toEqual([]);
    submit(group.tables, group.records(), ann, workOn(evening), evening.toISOString());
    expect(group.claims.map((row) => [row.cause, row.sign])).toEqual([["miss", -1]]);
  });

  it("takes a miss back before the day is submitted, but not after", () => {
    const { group, daily } = dayGroup();
    miss(group.tables, ann, daily, morning.toISOString());
    unmiss(group.tables, group.records(), ann, daily, morning);
    expect(group.claims).toEqual([]);
    miss(group.tables, ann, daily, morning.toISOString());
    submit(group.tables, group.records(), ann, noDayWork, evening.toISOString());
    unmiss(group.tables, group.records(), ann, daily, evening);
    expect(group.claims.map((row) => row.cause)).toEqual(["miss"]);
  });

  it("submits the last active day on a later day, with that day's misses, and only once", () => {
    const { group, daily, weekly } = dayGroup();
    claim(group.tables, group.records(), ann, weekly, 1, morning.toISOString());
    submitLastActiveDay(group.tables, group.records(), ann, [daily, weekly], nextMorning);
    expect(group.claims.map((row) => row.cause)).toEqual(["step", "miss"]);
    expect(new Date(group.submissions[0].at).getDate()).toBe(morning.getDate());
    submitLastActiveDay(group.tables, group.records(), ann, [daily, weekly], nextMorning);
    expect(group.submissions).toHaveLength(1);
  });

  it("submits yesterday with its misses even when the same deed is already done today, and leaves today's claims open", () => {
    const { group, daily, weekly } = dayGroup();
    claim(group.tables, group.records(), ann, weekly, 1, morning.toISOString());
    claim(group.tables, group.records(), ann, daily, 1, nextMorning.toISOString());
    submitLastActiveDay(group.tables, group.records(), ann, [daily, weekly], nextMorning);
    expect(group.submissions.map((row) => new Date(row.at).getDate())).toEqual([morning.getDate()]);
    expect(group.records().paidClaimsOf(group.submissions[0]).map((row) => [row.deedId, row.cause])).toEqual([
      [weekly.id, "step"],
      [daily.id, "miss"],
    ]);
    expect(group.records().unsubmittedClaims(ann).map((row) => [row.deedId, row.cause])).toEqual([[daily.id, "step"]]);
  });

  it("waits while the last activity is today, and does nothing for a member who did nothing", () => {
    const { group, daily } = dayGroup();
    submitLastActiveDay(group.tables, group.records(), ann, [daily], nextMorning);
    expect(group.submissions).toHaveLength(0);
    claim(group.tables, group.records(), ann, daily, 1, morning.toISOString());
    submitLastActiveDay(group.tables, group.records(), ann, [daily], evening);
    expect(group.submissions).toHaveLength(0);
  });
});

describe("claims on a Deed nobody pays for", () => {
  it("are never paid by the mentor", () => {
    const group = memoryGroup();
    const ownDeed = deedRow({ coin: "gold", ownerId: ann, origin: "written", payer: "nobody" });
    claim(group.tables, group.records(), ann, ownDeed, 1, nextTime());
    group.reviewBatch(ann, [ownDeed], "approved");
    expect(balance(ann, group.ledger).isEmpty()).toBe(true);
  });

  it("go to the member's own Deed, which the mentor pays at its coin once the bank funds it", () => {
    const group = memoryGroup();
    const copy = deedRow({ coin: "gold", ownerId: ann, origin: "store", payer: "bank" });
    claim(group.tables, group.records(), ann, copy, 1, nextTime());
    expect(group.claims[0].deedId).toBe(copy.id);
    group.reviewBatch(ann, [copy], "approved");
    expect(balance(ann, group.ledger).prices()).toEqual([{ count: 1, coin: "gold" }]);
    expect(group.records().deedMetrics(copy, ann).done).toBe(1);
  });
});

describe("a skip", () => {
  it("stays when the Deed is claimed after it, and leaves the claim pending in full", () => {
    const group = memoryGroup();
    const deed = deedRow({ coin: "bronze", repeat: "day" });
    skip(group.tables, ann, deed, nextTime());
    claim(group.tables, group.records(), ann, deed, 1, nextTime());
    expect(group.claims.map((row) => [row.cause, row.sign])).toEqual([["skip", -1], ["step", 1]]);
    expect(pendingOf(group, deed)).toBe(1);
  });

  it("is never cancelled by a −1 step's opposite +1", () => {
    const group = memoryGroup();
    const deed = deedRow({ repeat: "day" });
    skip(group.tables, ann, deed, nextTime());
    claim(group.tables, group.records(), ann, deed, 1, nextTime());
    claim(group.tables, group.records(), ann, deed, -1, nextTime());
    expect(group.claims.map((row) => row.cause)).toEqual(["skip"]);
  });

  it("is neutral: it adds no completion and takes no coin once its batch is approved", () => {
    const group = memoryGroup();
    const deed = deedRow({ coin: "silver", repeat: "day" });
    claim(group.tables, group.records(), ann, deed, 1, nextTime());
    skip(group.tables, ann, deed, nextTime());
    group.reviewBatch(ann, [deed], "approved");
    expect(group.records().deedMetrics(deed, ann).completions).toBe(1);
    expect(balance(ann, group.ledger).prices()).toEqual([{ count: 1, coin: "silver" }]);
  });
});

describe("roll — a random deed earns a bonus when it is done before the next roll", () => {
  const firstDeed = () => 0;
  const rollBonus = { count: 2, coin: "copper" } as const;

  function approve(group: ReturnType<typeof memoryGroup>, deed: ReturnType<typeof deedRow>) {
    group.reviewBatch(ann, [deed], "approved", { bonusPriceByKind: { roll: rollBonus, star: noCoins } });
  }

  it("marks a step on the rolled deed as a roll, and approving it pays the bonus on top", () => {
    const group = memoryGroup();
    const deed = deedRow({ coin: "silver" });
    roll(group.tables, group.records(), ann, [deed], firstDeed, nextTime());
    claim(group.tables, group.records(), ann, deed, 1, nextTime());
    expect(group.claims[0].cause).toBe("roll");
    approve(group, deed);
    expect(balance(ann, group.ledger).prices()).toEqual([
      { count: 1, coin: "silver" },
      { count: 2, coin: "copper" },
    ]);
  });

  it("uses the roll up, so the next step on the same deed earns no bonus", () => {
    const group = memoryGroup();
    const deed = deedRow({ coin: "silver" });
    roll(group.tables, group.records(), ann, [deed], firstDeed, nextTime());
    claim(group.tables, group.records(), ann, deed, 1, nextTime());
    claim(group.tables, group.records(), ann, deed, 1, nextTime());
    expect(group.claims.map((row) => row.cause)).toEqual(["roll", "step"]);
  });

  it("drops the bonus of a deed rolled away from before it was done", () => {
    const group = memoryGroup();
    const skippedDeed = deedRow({ coin: "silver" });
    const otherDeed = deedRow({ coin: "gold" });
    roll(group.tables, group.records(), ann, [skippedDeed, otherDeed], firstDeed, nextTime());
    roll(group.tables, group.records(), ann, [skippedDeed, otherDeed], firstDeed, nextTime());
    expect(group.rolls.map((row) => row.deedId)).toEqual([skippedDeed.id, otherDeed.id]);
    claim(group.tables, group.records(), ann, skippedDeed, 1, nextTime());
    expect(group.claims[0].cause).toBe("step");
    approve(group, skippedDeed);
    expect(balance(ann, group.ledger).prices()).toEqual([{ count: 1, coin: "silver" }]);
  });

  it("brings the roll back when its step is undone", () => {
    const group = memoryGroup();
    const deed = deedRow();
    roll(group.tables, group.records(), ann, [deed], firstDeed, nextTime());
    claim(group.tables, group.records(), ann, deed, 1, nextTime());
    claim(group.tables, group.records(), ann, deed, -1, nextTime());
    expect(group.claims).toHaveLength(0);
    claim(group.tables, group.records(), ann, deed, 1, nextTime());
    expect(group.claims[0].cause).toBe("roll");
  });

  it("keeps one member's roll from marking another member's step", () => {
    const group = memoryGroup();
    const deed = deedRow();
    roll(group.tables, group.records(), bob, [deed], firstDeed, nextTime());
    claim(group.tables, group.records(), ann, deed, 1, nextTime());
    expect(group.claims[0].cause).toBe("step");
  });

  it("rolls nothing without candidates, and repeats the last deed only when it is the only one", () => {
    const group = memoryGroup();
    const deed = deedRow();
    expect(roll(group.tables, group.records(), ann, [], firstDeed, nextTime())).toBeUndefined();
    expect(group.rolls).toHaveLength(0);
    roll(group.tables, group.records(), ann, [deed], firstDeed, nextTime());
    expect(roll(group.tables, group.records(), ann, [deed], firstDeed, nextTime())).toBe(deed);
  });
});

describe("unskip — takes back this period's skip only", () => {
  const tuesday = new Date(2026, 11, 8, 10);
  const wednesday = new Date(2026, 11, 9, 10);

  it("removes a skip made this period", () => {
    const group = memoryGroup();
    const daily = deedRow({ repeat: "day" });
    skip(group.tables, ann, daily, wednesday.toISOString());
    unskip(group.tables, group.records(), ann, daily, wednesday);
    expect(group.claims).toEqual([]);
  });

  it("keeps an earlier period's skip and every step claim", () => {
    const group = memoryGroup();
    const daily = deedRow({ repeat: "day" });
    skip(group.tables, ann, daily, tuesday.toISOString());
    claim(group.tables, group.records(), ann, daily, 1, wednesday.toISOString());
    unskip(group.tables, group.records(), ann, daily, wednesday);
    expect(group.claims.map((row) => row.cause)).toEqual(["skip", "step"]);
  });
});

describe("a deed nobody pays for", () => {
  it("is approved like any other deed and pays nothing", () => {
    const group = memoryGroup();
    const unpaid = deedRow({ coin: "none", repeat: "never" });
    claim(group.tables, group.records(), ann, unpaid, 1, nextTime());
    group.reviewBatch(ann, [unpaid], "approved");
    expect(group.records().claimState(group.claims[0])).toBe("approved");
    expect(group.records().deedMetrics(unpaid, ann).completions).toBe(1);
    expect(balance(ann, group.ledger).isEmpty()).toBe(true);
  });
});

describe("star — a deed the mentor starred earns a bonus on every approved step", () => {
  const starBonus = { count: 3, coin: "copper" } as const;
  const bonusPriceByKind = { roll: { count: 2, coin: "bronze" }, star: starBonus } as const;

  function claimAndApprove(group: ReturnType<typeof memoryGroup>, deed: ReturnType<typeof deedRow>) {
    claim(group.tables, group.records(), ann, deed, 1, nextTime());
    group.reviewBatch(ann, [deed], "approved", { bonusPriceByKind });
  }

  it("pays the price and the star bonus, keyed by the claim", () => {
    const group = memoryGroup();
    const deed = deedRow({ coin: "silver", starred: true });
    claimAndApprove(group, deed);
    expect(balance(ann, group.ledger).prices()).toEqual([
      { count: 1, coin: "silver" },
      { count: 3, coin: "copper" },
    ]);
    expect(group.ledger.find((entry) => entry.type === "bonus")?.requestId).toBe(`star:${group.claims[0].id}`);
  });

  it("stops paying the bonus once the star is removed", () => {
    const group = memoryGroup();
    const deed = deedRow({ coin: "silver", starred: true });
    claimAndApprove(group, deed);
    claimAndApprove(group, { ...deed, starred: false });
    expect(group.ledger.filter((entry) => entry.type === "bonus")).toHaveLength(1);
  });

  it("starts paying the bonus once the star is added", () => {
    const group = memoryGroup();
    const deed = deedRow({ coin: "silver" });
    claimAndApprove(group, deed);
    claimAndApprove(group, { ...deed, starred: true });
    expect(group.ledger.filter((entry) => entry.type === "bonus")).toHaveLength(1);
  });

  it("pays no bonus for a declined starred line", () => {
    const group = memoryGroup();
    const deed = deedRow({ coin: "silver", starred: true });
    claim(group.tables, group.records(), ann, deed, 1, nextTime());
    group.reviewBatch(ann, [deed], "approved", { bonusPriceByKind, declinedLines: [{ claims: [group.claims[0]] }] });
    expect(group.ledger).toHaveLength(0);
  });

  it("stacks with the roll bonus on a rolled starred deed", () => {
    const group = memoryGroup();
    const deed = deedRow({ coin: "silver", starred: true });
    roll(group.tables, group.records(), ann, [deed], () => 0, nextTime());
    claimAndApprove(group, deed);
    expect(balance(ann, group.ledger).prices()).toEqual([
      { count: 1, coin: "silver" },
      { count: 2, coin: "bronze" },
      { count: 3, coin: "copper" },
    ]);
  });
});
