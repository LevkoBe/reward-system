import { describe, expect, it } from "vitest";
import { claim, effectsOfMove, hideDeed, placeDeed, planIfDecided, skip, unhideDeed, unskip } from "../../commands/commands";
import { deedRow, memoryGroup, memoryTable } from "../../commands/__tests__/memoryGroup";
import type { Deed } from "../../data/data";
import { deedCards, kindOf, orderAtIndex, placementFor, sortedCards, standingOf, type DeedCard, type DeedStanding } from "../derived";

const wednesday = new Date(2026, 11, 9, 10);
const thursday = new Date(2026, 11, 10, 10);
const nextMonday = new Date(2026, 11, 14, 10);

type ClaimStep = 1 | -1 | "skip";

function standingsAt(now: Date, deeds: Deed[], claims: [Deed, ClaimStep, Date][]): DeedStanding[] {
  const group = memoryGroup();
  for (const [deed, step, at] of claims) {
    if (step === "skip") skip(group.tables, "ann", deed, at.toISOString());
    else claim(group.tables, group.records(), "ann", deed, step, at.toISOString());
  }
  const context = { memberId: "ann", records: group.records(), now };
  return deeds.map((deed) => standingOf(deed, context));
}

describe("kindOf", () => {
  it("is repeatable with a repeat, planned with only a due date, and one-time with neither", () => {
    expect(kindOf({ repeat: "week", dueOn: "2026-12-31" })).toBe("repeatable");
    expect(kindOf({ repeat: "never", dueOn: "2026-12-31" })).toBe("planned");
    expect(kindOf({ repeat: "never", dueOn: undefined })).toBe("one-time");
  });
});

describe("standingOf", () => {
  it("finishes a one-time Deed once claimed, for good", () => {
    const quest = deedRow({ repeat: "never" });
    expect(standingsAt(nextMonday, [quest], [[quest, 1, wednesday]])).toEqual(["finished"]);
  });

  it("finishes a repeatable Deed for its period only, so it resurfaces the next period", () => {
    const daily = deedRow({ repeat: "day" });
    const weekly = deedRow({ repeat: "week" });
    const claims: [Deed, 1, Date][] = [[daily, 1, wednesday], [weekly, 1, wednesday]];
    expect(standingsAt(wednesday, [daily, weekly], claims)).toEqual(["finished", "finished"]);
    expect(standingsAt(thursday, [daily, weekly], claims)).toEqual(["open", "finished"]);
    expect(standingsAt(nextMonday, [daily, weekly], claims)).toEqual(["open", "open"]);
  });

  it("marks a repeatable Deed skipped after a skip this period, and open again the next", () => {
    const daily = deedRow({ repeat: "day" });
    expect(standingsAt(wednesday, [daily], [[daily, "skip", wednesday]])).toEqual(["skipped"]);
    expect(standingsAt(thursday, [daily], [[daily, "skip", wednesday]])).toEqual(["open"]);
  });

  it("finishes a skipped repeatable Deed once it is claimed in the same period", () => {
    const daily = deedRow({ repeat: "day" });
    const claims: [Deed, ClaimStep, Date][] = [[daily, "skip", wednesday], [daily, 1, wednesday]];
    expect(standingsAt(wednesday, [daily], claims)).toEqual(["finished"]);
  });

  it("keeps a plain −1 step from skipping a repeatable Deed", () => {
    const daily = deedRow({ repeat: "day" });
    expect(standingsAt(wednesday, [daily], [[daily, -1, wednesday]])).toEqual(["open"]);
  });

  it("treats a backlog Deed as one-time even when it has a repeat", () => {
    const backlogDaily = deedRow({ repeat: "day", list: "important-not-urgent" });
    expect(standingsAt(nextMonday, [backlogDaily], [[backlogDaily, 1, wednesday]])).toEqual(["finished"]);
  });

  it("puts a hidden Deed in Hidden whatever its claims", () => {
    const quest = deedRow({ repeat: "never", archived: true });
    expect(standingsAt(wednesday, [quest], [[quest, 1, wednesday]])).toEqual(["hidden"]);
  });
});

describe("skipping a repeatable Deed", () => {
  it("records a −1 skip claim this period even when an older +1 claim is still pending", () => {
    const group = memoryGroup();
    const daily = deedRow({ repeat: "day" });
    claim(group.tables, group.records(), "ann", daily, 1, new Date(2026, 11, 1, 10).toISOString());
    skip(group.tables, "ann", daily, wednesday.toISOString());
    const context = { memberId: "ann", records: group.records(), now: wednesday };
    expect(group.claims.map((row) => row.sign)).toEqual([1, -1]);
    expect(standingOf(daily, context)).toBe("skipped");
  });
});

describe("deedCards", () => {
  it("files each Deed by its list, kind and standing, with skipped ones in Skipped", () => {
    const backlog = deedRow({ list: "important-not-urgent", repeat: "never", order: 0 });
    const oneTime = deedRow({ repeat: "never", order: 1 });
    const dueThisWeek = deedRow({ repeat: "never", dueOn: "2026-12-12", order: 2 });
    const skippedDaily = deedRow({ repeat: "day", order: 3 });
    const otherDaily = deedRow({ repeat: "day", order: 4 });
    const finished = deedRow({ repeat: "never", order: 5 });
    const hidden = deedRow({ repeat: "never", order: 6 });
    const standingById: Record<string, DeedStanding> = { [skippedDaily.id]: "skipped", [finished.id]: "finished", [hidden.id]: "hidden" };
    const cards = deedCards(
      [backlog, oneTime, dueThisWeek, skippedDaily, otherDaily, finished, hidden],
      (deed) => standingById[deed.id] ?? "open",
      wednesday,
    );
    expect(cards.map((card) => [card.id, card.column])).toEqual([
      [backlog.id, "important-not-urgent"],
      [oneTime.id, "one-time"],
      [dueThisWeek.id, "planned:week"],
      [skippedDaily.id, "skipped"],
      [otherDaily.id, "repeatable:day"],
      [finished.id, "finished"],
      [hidden.id, "hidden"],
    ]);
  });

  it("gives a dropped Deed the fields of its column, which file it back into that column", () => {
    const deed = deedRow({ list: "important-not-urgent", repeat: "never" });
    const planned = { ...deed, ...placementFor("planned:month", wednesday) };
    expect(planned).toMatchObject({ list: "plan", repeat: "never", dueOn: "2026-12-31" });
    expect(deedCards([planned], () => "open", wednesday)[0].column).toBe("planned:month");
    const repeating = { ...planned, ...placementFor("repeatable:week", wednesday) };
    expect(repeating).toMatchObject({ repeat: "week", dueOn: undefined });
    expect(deedCards([repeating], () => "open", wednesday)[0].column).toBe("repeatable:week");
    expect({ ...repeating, ...placementFor("important-not-urgent", wednesday) }).toMatchObject({
      list: "important-not-urgent",
      repeat: "never",
      dueOn: undefined,
    });
  });

  it("orders a dropped card between its new neighbours", () => {
    const cards = deedCards([deedRow({ repeat: "never", order: 1 }), deedRow({ repeat: "never", order: 3 })], () => "open", wednesday);
    expect(orderAtIndex(cards, "one-time", 1, "moved")).toBe(2);
    expect(orderAtIndex(cards, "one-time", 0, "moved")).toBe(0);
    expect(orderAtIndex(cards, "one-time", 2, "moved")).toBe(4);
  });

  it("shows the backlog newest first and orders a drop to match", () => {
    const older = deedRow({ name: "Older", list: "important-not-urgent", repeat: "never", order: 1 });
    const newer = deedRow({ name: "Newer", list: "important-not-urgent", repeat: "never", order: 3 });
    const cards = deedCards([older, newer], () => "open", wednesday);
    expect(cards.map((card) => card.name)).toEqual(["Newer", "Older"]);
    expect(orderAtIndex(cards, "important-not-urgent", 0, "moved")).toBe(4);
    expect(orderAtIndex(cards, "important-not-urgent", 2, "moved")).toBe(0);
  });
});

describe("effectsOfMove", () => {
  it("claims when a card enters Finished and takes the claim back when it leaves for a list", () => {
    expect(effectsOfMove("one-time", "finished")).toMatchObject({ claimStep: 1, placesIn: undefined });
    expect(effectsOfMove("finished", "one-time")).toMatchObject({ claimStep: -1, placesIn: "one-time" });
  });

  it("hides a card dropped in Hidden and shows it again when it leaves, without touching claims", () => {
    const untouched = { unskips: false, skips: false, claimStep: undefined };
    expect(effectsOfMove("important-not-urgent", "hidden")).toEqual({ ...untouched, hides: true, unhides: false, placesIn: undefined });
    expect(effectsOfMove("hidden", "important-not-urgent")).toEqual({ ...untouched, hides: false, unhides: true, placesIn: "important-not-urgent" });
    expect(effectsOfMove("finished", "hidden")).toMatchObject({ hides: true, claimStep: undefined });
  });

  it("only re-places a card moved between lists", () => {
    expect(effectsOfMove("important-not-urgent", "repeatable:week")).toEqual({
      hides: false,
      unhides: false,
      unskips: false,
      skips: false,
      claimStep: undefined,
      placesIn: "repeatable:week",
    });
  });

  it("skips a card dropped in Skipped and takes the skip back when it leaves for a list", () => {
    expect(effectsOfMove("repeatable:day", "skipped")).toMatchObject({ skips: true, unskips: false, placesIn: undefined });
    expect(effectsOfMove("skipped", "repeatable:day")).toMatchObject({ skips: false, unskips: true, placesIn: "repeatable:day" });
  });
});

describe("a skipped repeatable Deed on the board", () => {
  function columnsAt(now: Date, daily: Deed, steps: ((group: ReturnType<typeof memoryGroup>) => void)[]) {
    const group = memoryGroup();
    for (const step of steps) step(group);
    const context = { memberId: "ann", records: group.records(), now };
    return deedCards([daily], (deed) => standingOf(deed, context), now).map((card) => card.column);
  }

  it("stays in Skipped for the rest of its period and is back in its list when the next one starts", () => {
    const daily = deedRow({ repeat: "day" });
    const skipOnWednesday = (group: ReturnType<typeof memoryGroup>) => skip(group.tables, "ann", daily, wednesday.toISOString());
    expect(columnsAt(wednesday, daily, [skipOnWednesday])).toEqual(["skipped"]);
    expect(columnsAt(thursday, daily, [skipOnWednesday])).toEqual(["repeatable:day"]);
  });

  it("goes back to its list on unskip, and to Skipped again on a new skip", () => {
    const daily = deedRow({ repeat: "day" });
    const skipNow = (group: ReturnType<typeof memoryGroup>) => skip(group.tables, "ann", daily, wednesday.toISOString());
    const unskipNow = (group: ReturnType<typeof memoryGroup>) => unskip(group.tables, group.records(), "ann", daily, wednesday);
    expect(columnsAt(wednesday, daily, [skipNow, unskipNow])).toEqual(["repeatable:day"]);
    expect(columnsAt(wednesday, daily, [skipNow, unskipNow, skipNow])).toEqual(["skipped"]);
  });
});

describe("moving a Deed on the board", () => {
  function boardOf(deed: Deed) {
    const deeds = [deed];
    const table = memoryTable(deeds);
    const columnNow = () => deedCards(deeds, (shown) => (shown.archived ? "hidden" : "open"), wednesday)[0].column;
    return { deeds, table, columnNow };
  }

  it("re-places the member's own row both ways, never adding a copy", () => {
    const board = boardOf(deedRow({ repeat: "never" }));
    placeDeed(board.table, board.deeds[0], "repeatable:week", 0, wednesday);
    expect(board.deeds).toHaveLength(1);
    expect(board.columnNow()).toBe("repeatable:week");
    placeDeed(board.table, board.deeds[0], "one-time", 0, wednesday);
    expect(board.deeds).toHaveLength(1);
    expect(board.columnNow()).toBe("one-time");
  });

  it("hides a Deed into Hidden and shows it back in its list", () => {
    const board = boardOf(deedRow({ repeat: "never" }));
    hideDeed(board.table, board.deeds[0]);
    expect(board.columnNow()).toBe("hidden");
    unhideDeed(board.table, board.deeds[0]);
    expect(board.columnNow()).toBe("one-time");
    hideDeed(board.table, board.deeds[0]);
    expect(board.columnNow()).toBe("hidden");
  });

  it("keeps the bank paying for a copy moved to another list", () => {
    const board = boardOf(deedRow({ repeat: "never", payer: "bank" }));
    placeDeed(board.table, board.deeds[0], "repeatable:day", 0, wednesday);
    expect(board.deeds[0]).toMatchObject({ payer: "bank", repeat: "day" });
  });
});

describe("planIfDecided", () => {
  function listAfterSave(deed: Deed): Deed["list"] {
    const deeds = [deed];
    planIfDecided(memoryTable(deeds), deed);
    return deeds[0].list;
  }

  it("moves a backlog Deed to the plan once it repeats or has a due date", () => {
    expect(listAfterSave(deedRow({ list: "important-urgent", repeat: "week" }))).toBe("plan");
    expect(listAfterSave(deedRow({ list: "important-urgent", repeat: "never", dueOn: "2026-12-31" }))).toBe("plan");
  });

  it("leaves an undecided backlog Deed in its quadrant", () => {
    expect(listAfterSave(deedRow({ list: "important-urgent", repeat: "never" }))).toBe("important-urgent");
  });
});

describe("sortedCards", () => {
  const cardOf = (deed: Deed): DeedCard => ({ ...deed, column: "one-time", standing: "open" });
  const apple = cardOf(deedRow({ id: "apple", name: "Apple", coin: "bronze", createdAt: "2026-12-02T00:00:00Z" }));
  const cherry = cardOf(deedRow({ id: "cherry", name: "Cherry", coin: "gold", createdAt: "2026-12-03T00:00:00Z" }));
  const banana = cardOf(deedRow({ id: "banana", name: "Banana", coin: "none", createdAt: undefined }));
  const cards = [banana, cherry, apple];
  const latestStepAtByDeedId = new Map([
    ["apple", "2026-12-09T00:00:00Z"],
    ["banana", "2026-12-05T00:00:00Z"],
  ]);
  const idsSortedBy = (sort: Parameters<typeof sortedCards>[1]) =>
    sortedCards(cards, sort, latestStepAtByDeedId).map((card) => card.id);

  it("keeps the board's own order when sorted manually", () => {
    expect(idsSortedBy("manual")).toEqual(["banana", "cherry", "apple"]);
  });

  it("sorts by name, by price from highest, by newest, and by most recently done", () => {
    expect(idsSortedBy("name")).toEqual(["apple", "banana", "cherry"]);
    expect(idsSortedBy("price")).toEqual(["cherry", "apple", "banana"]);
    expect(idsSortedBy("newest")).toEqual(["cherry", "apple", "banana"]);
    expect(idsSortedBy("recentlyDone")).toEqual(["apple", "banana", "cherry"]);
  });
});
