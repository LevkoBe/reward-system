import { describe, expect, it } from "vitest";
import { balance } from "../../derived/derived";
import { claim, justify, review, roll, skip, unskip } from "../commands";
import { deedRow, memoryGroup, nextTime } from "./memoryGroup";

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

  it("−1 with nothing pending records a negative unit, and approving it lowers the balance", () => {
    const group = memoryGroup();
    const deed = deedRow({ coin: "gold" });
    claim(group.tables, group.records(), ann, deed, 1, nextTime());
    review(group.tables, group.claims[0], deed, "approved", { at: nextTime() });
    claim(group.tables, group.records(), ann, deed, -1, nextTime());
    expect(group.claims[1].sign).toBe(-1);
    review(group.tables, group.claims[1], deed, "approved", { at: nextTime() });
    expect(balance(ann, group.ledger).isEmpty()).toBe(true);
    expect(group.records().deedMetrics(deed, ann)).toMatchObject({ done: 0, pending: 0, completions: 0 });
  });
});

describe("review", () => {
  it("a questioned unit still counts as pending, and approving it moves it to the ledger", () => {
    const group = memoryGroup();
    const deed = deedRow({ coin: "gold" });
    claim(group.tables, group.records(), ann, deed, 1, nextTime());
    const [unit] = group.claims;
    review(group.tables, unit, deed, "questioned", { note: "Really?", at: nextTime() });
    expect(group.records().requestState(unit.id)).toBe("questioned");
    expect(pendingOf(group, deed)).toBe(1);

    justify(group.tables, unit, "I did it twice");
    review(group.tables, group.claims[0], deed, "approved", { at: nextTime() });
    expect(group.records().requestState(unit.id)).toBe("approved");
    expect(pendingOf(group, deed)).toBe(0);
    expect(group.ledger).toMatchObject([{ memberId: ann, type: "earn", amount: 1, coin: "gold", requestId: unit.id }]);
    expect(group.claims[0].note).toBe("I did it twice");
  });

  it("a rejected unit leaves pending and never reaches the ledger", () => {
    const group = memoryGroup();
    const deed = deedRow();
    claim(group.tables, group.records(), ann, deed, 1, nextTime());
    review(group.tables, group.claims[0], deed, "rejected", { at: nextTime() });
    expect(pendingOf(group, deed)).toBe(0);
    expect(group.ledger).toHaveLength(0);
  });

  it("a −1 step doesn't cancel a questioned unit", () => {
    const group = memoryGroup();
    const deed = deedRow();
    claim(group.tables, group.records(), ann, deed, 1, nextTime());
    review(group.tables, group.claims[0], deed, "questioned", { at: nextTime() });
    claim(group.tables, group.records(), ann, deed, -1, nextTime());
    expect(group.claims.map((unit) => unit.sign)).toEqual([1, -1]);
  });
});

describe("claims on a Deed that isn't public", () => {
  it("are not paid while the Deed is a player's own", () => {
    const group = memoryGroup();
    const ownDeed = deedRow({ coin: "gold", stage: "private", ownerId: ann });
    claim(group.tables, group.records(), ann, ownDeed, 1, nextTime());
    review(group.tables, group.claims[0], ownDeed, "approved", { at: nextTime() });
    expect(group.ledger).toEqual([]);
    expect(group.records().requestState(group.claims[0].id)).toBe("pending");
  });

  it("on a draft of a public Deed go to the public Deed", () => {
    const group = memoryGroup();
    const publicDeed = deedRow({ coin: "gold" });
    const draft = deedRow({ coin: "bronze", stage: "private", ownerId: ann, replacesId: publicDeed.id });
    claim(group.tables, group.records(), ann, draft, 1, nextTime());
    expect(group.claims[0].deedId).toBe(publicDeed.id);
    review(group.tables, group.claims[0], publicDeed, "approved", { at: nextTime() });
    expect(balance(ann, group.ledger).prices()).toEqual([{ count: 1, coin: "gold" }]);
    expect(group.records().deedMetrics(draft, ann).done).toBe(1);
  });
});

describe("a skip", () => {
  it("stays when the Deed is claimed after it, and both count as pending", () => {
    const group = memoryGroup();
    const deed = deedRow({ coin: "bronze", repeat: "day" });
    skip(group.tables, ann, deed, nextTime());
    claim(group.tables, group.records(), ann, deed, 1, nextTime());
    expect(group.claims.map((row) => [row.cause, row.sign])).toEqual([["skip", -1], ["step", 1]]);
    expect(pendingOf(group, deed)).toBe(0);
  });

  it("is never cancelled by a −1 step's opposite +1", () => {
    const group = memoryGroup();
    const deed = deedRow({ repeat: "day" });
    skip(group.tables, ann, deed, nextTime());
    claim(group.tables, group.records(), ann, deed, 1, nextTime());
    claim(group.tables, group.records(), ann, deed, -1, nextTime());
    expect(group.claims.map((row) => row.cause)).toEqual(["skip"]);
  });

  it("adds no completion once approved, but takes back the Deed's coin", () => {
    const group = memoryGroup();
    const deed = deedRow({ coin: "silver", repeat: "day" });
    claim(group.tables, group.records(), ann, deed, 1, nextTime());
    skip(group.tables, ann, deed, nextTime());
    for (const unit of [...group.claims]) review(group.tables, unit, deed, "approved", { at: nextTime() });
    expect(group.records().deedMetrics(deed, ann).completions).toBe(1);
    expect(balance(ann, group.ledger).isEmpty()).toBe(true);
  });
});

describe("roll — a random deed earns a bonus when it is done before the next roll", () => {
  const firstDeed = () => 0;
  const rollBonus = { count: 2, coin: "copper" } as const;

  function approve(group: ReturnType<typeof memoryGroup>, deed: ReturnType<typeof deedRow>, claimIndex: number) {
    review(group.tables, group.claims[claimIndex], deed, "approved", { at: nextTime(), rollBonus });
  }

  it("marks a step on the rolled deed as a roll, and approving it pays the bonus on top", () => {
    const group = memoryGroup();
    const deed = deedRow({ coin: "silver" });
    roll(group.tables, group.records(), ann, [deed], firstDeed, nextTime());
    claim(group.tables, group.records(), ann, deed, 1, nextTime());
    expect(group.claims[0].cause).toBe("roll");
    approve(group, deed, 0);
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
    approve(group, skippedDeed, 0);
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
    review(group.tables, group.claims[0], unpaid, "approved", { at: nextTime() });
    expect(group.records().requestState(group.claims[0].id)).toBe("approved");
    expect(group.records().deedMetrics(unpaid, ann).completions).toBe(1);
    expect(balance(ann, group.ledger).isEmpty()).toBe(true);
  });
});
