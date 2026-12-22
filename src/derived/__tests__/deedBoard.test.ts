import { describe, expect, it } from "vitest";
import { claim, createDeedIn, miss, placeDeed, skip, unmiss, unskip } from "../../commands/commands";
import { deedRow, memoryGroup, memoryTable } from "../../commands/__tests__/memoryGroup";
import type { Deed } from "../../data/data";
import {
  deedCards,
  deedColumnOf,
  kindOf,
  orderAtIndex,
  placementFor,
  sortedCards,
  standingOf,
  type DeedCard,
  type DeedStanding,
} from "../derived";

const wednesday = new Date(2026, 11, 9, 10);
const thursday = new Date(2026, 11, 10, 10);
const nextMonday = new Date(2026, 11, 14, 10);

type ClaimStep = 1 | -1 | "skip";
type Group = ReturnType<typeof memoryGroup>;

function groupWith(claims: [Deed, ClaimStep, Date][]): Group {
  const group = memoryGroup();
  for (const [deed, step, at] of claims) {
    if (step === "skip") skip(group.tables, "ann", deed, at.toISOString());
    else claim(group.tables, group.records(), "ann", deed, step, at.toISOString());
  }
  return group;
}

function contextAt(now: Date, group: Group) {
  return { memberId: "ann", records: group.records(), now };
}

function standingsAt(now: Date, deeds: Deed[], claims: [Deed, ClaimStep, Date][]): DeedStanding[] {
  const context = contextAt(now, groupWith(claims));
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

  it("skips a one-time Deed for good", () => {
    const quest = deedRow({ repeat: "never" });
    expect(standingsAt(nextMonday, [quest], [[quest, "skip", wednesday]])).toEqual(["skipped"]);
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

  it("ignores the archived flag, so a Deed hidden before is open again", () => {
    const quest = deedRow({ repeat: "never", archived: true });
    expect(standingsAt(wednesday, [quest], [])).toEqual(["open"]);
  });
});

describe("skipping a Deed", () => {
  it("records a −1 skip claim this period even when an older +1 claim is still pending", () => {
    const group = memoryGroup();
    const daily = deedRow({ repeat: "day" });
    claim(group.tables, group.records(), "ann", daily, 1, new Date(2026, 11, 1, 10).toISOString());
    skip(group.tables, "ann", daily, wednesday.toISOString());
    expect(group.claims.map((row) => row.sign)).toEqual([1, -1]);
    expect(standingOf(daily, contextAt(wednesday, group))).toBe("skipped");
  });

  it.each(["never", "day"] as const)("opens a skipped Deed (repeat %s) on unskip and skips it again on a new skip", (repeat) => {
    const group = memoryGroup();
    const deed = deedRow({ repeat });
    const standingNow = () => standingOf(deed, contextAt(wednesday, group));
    skip(group.tables, "ann", deed, wednesday.toISOString());
    expect(standingNow()).toBe("skipped");
    unskip(group.tables, group.records(), "ann", deed, wednesday);
    expect(standingNow()).toBe("open");
    skip(group.tables, "ann", deed, wednesday.toISOString());
    expect(standingNow()).toBe("skipped");
  });
});

describe("missing a Deed", () => {
  type Mark = "miss" | "skip";

  function marked(group: Group, deed: Deed, mark: Mark) {
    if (mark === "miss") miss(group.tables, "ann", deed, wednesday.toISOString());
    else skip(group.tables, "ann", deed, wednesday.toISOString());
  }

  function unmarked(group: Group, deed: Deed, mark: Mark) {
    if (mark === "miss") unmiss(group.tables, group.records(), "ann", deed, wednesday);
    else unskip(group.tables, group.records(), "ann", deed, wednesday);
  }

  const standingByMark: Record<Mark, DeedStanding> = { miss: "missed", skip: "skipped" };

  it.each([
    ["miss", "skip"],
    ["skip", "miss"],
  ] as const)("switches a Deed from %s to %s through open", (first, second) => {
    const group = memoryGroup();
    const daily = deedRow({ repeat: "day" });
    const standingNow = () => standingOf(daily, contextAt(wednesday, group));
    marked(group, daily, first);
    expect(standingNow()).toBe(standingByMark[first]);
    unmarked(group, daily, first);
    expect(standingNow()).toBe("open");
    marked(group, daily, second);
    expect(standingNow()).toBe(standingByMark[second]);
  });

  it("finishes a missed Deed once it is claimed after all", () => {
    const group = memoryGroup();
    const daily = deedRow({ repeat: "day" });
    miss(group.tables, "ann", daily, wednesday.toISOString());
    claim(group.tables, group.records(), "ann", daily, 1, wednesday.toISOString());
    expect(standingOf(daily, contextAt(wednesday, group))).toBe("finished");
  });

  it("opens a repeatable Deed missed yesterday again today", () => {
    const group = memoryGroup();
    const daily = deedRow({ repeat: "day" });
    miss(group.tables, "ann", daily, wednesday.toISOString());
    expect(standingOf(daily, contextAt(thursday, group))).toBe("open");
  });
});

describe("deedCards", () => {
  it("files each Deed by its kind in board order, keeping settled ones in their list", () => {
    const finished = deedRow({ repeat: "never", order: 0 });
    const oneTime = deedRow({ repeat: "never", order: 1 });
    const dueThisWeek = deedRow({ repeat: "never", dueOn: "2026-12-12", order: 2 });
    const skippedDaily = deedRow({ repeat: "day", order: 3 });
    const otherDaily = deedRow({ repeat: "day", order: 4 });
    const standingById: Record<string, DeedStanding> = { [skippedDaily.id]: "skipped", [finished.id]: "finished" };
    const cards = deedCards(
      [finished, oneTime, dueThisWeek, skippedDaily, otherDaily],
      (deed) => standingById[deed.id] ?? "open",
      wednesday,
    );
    expect(cards.map((card) => [card.id, card.column, card.standing])).toEqual([
      [finished.id, "one-time", "finished"],
      [oneTime.id, "one-time", "open"],
      [dueThisWeek.id, "planned:week", "open"],
      [skippedDaily.id, "repeatable:day", "skipped"],
      [otherDaily.id, "repeatable:day", "open"],
    ]);
  });

  it("gives a dropped Deed the fields of its column, which file it back into that column", () => {
    const deed = deedRow({ repeat: "never" });
    const planned = { ...deed, ...placementFor("planned:month", wednesday) };
    expect(planned).toMatchObject({ repeat: "never", dueOn: "2026-12-31" });
    expect(deedColumnOf(planned, wednesday)).toBe("planned:month");
    const repeating = { ...planned, ...placementFor("repeatable:week", wednesday) };
    expect(repeating).toMatchObject({ repeat: "week", dueOn: undefined });
    expect(deedColumnOf(repeating, wednesday)).toBe("repeatable:week");
    const oneTime = { ...repeating, ...placementFor("one-time", wednesday) };
    expect(oneTime).toMatchObject({ repeat: "never", dueOn: undefined });
    expect(deedColumnOf(oneTime, wednesday)).toBe("one-time");
  });

  it("files a custom Deed into the Custom stack, and keeps its schedule for a later return when it moves to another column", () => {
    const deed = deedRow({ repeat: "never" });
    const custom = { ...deed, ...placementFor("repeatable:custom", wednesday, "0 0 * * 1,3,5") };
    expect(custom).toMatchObject({ repeat: "custom", schedule: "0 0 * * 1,3,5", dueOn: undefined });
    expect(deedColumnOf(custom, wednesday)).toBe("repeatable:custom");
    const weekly = { ...custom, ...placementFor("repeatable:week", wednesday, "0 0 * * 1") };
    expect(weekly).toMatchObject({ repeat: "week", schedule: "0 0 * * 1,3,5" });
    expect(deedColumnOf(weekly, wednesday)).toBe("repeatable:week");
  });

  it("orders a dropped card between its new neighbours", () => {
    const cards = deedCards([deedRow({ repeat: "never", order: 1 }), deedRow({ repeat: "never", order: 3 })], () => "open", wednesday);
    expect(orderAtIndex(cards, "one-time", 1, "moved")).toBe(2);
    expect(orderAtIndex(cards, "one-time", 0, "moved")).toBe(0);
    expect(orderAtIndex(cards, "one-time", 2, "moved")).toBe(4);
  });
});

describe("planned Today and Tomorrow", () => {
  const dueOn = (date: string) => deedRow({ repeat: "never", dueOn: date });

  it("files a Deed due today or overdue under Today, one due tomorrow under Tomorrow, and a later one by its period", () => {
    expect(deedColumnOf(dueOn("2026-12-09"), wednesday)).toBe("planned:day");
    expect(deedColumnOf(dueOn("2026-12-01"), wednesday)).toBe("planned:day");
    expect(deedColumnOf(dueOn("2026-12-10"), wednesday)).toBe("planned:tomorrow");
    expect(deedColumnOf(dueOn("2026-12-11"), wednesday)).toBe("planned:week");
  });

  it("moves a Deed due tomorrow into Today the next day", () => {
    const deed = { ...deedRow({ repeat: "never" }), ...placementFor("planned:tomorrow", wednesday) };
    expect(deed.dueOn).toBe("2026-12-10");
    expect(deedColumnOf(deed, wednesday)).toBe("planned:tomorrow");
    expect(deedColumnOf(deed, thursday)).toBe("planned:day");
  });

  it("moves a Deed from Today to Tomorrow and back", () => {
    const deeds = [deedRow({ repeat: "never" })];
    const table = memoryTable(deeds);
    placeDeed(table, deeds[0], "planned:day", 0, { today: wednesday });
    expect(deedColumnOf(deeds[0], wednesday)).toBe("planned:day");
    placeDeed(table, deeds[0], "planned:tomorrow", 0, { today: wednesday });
    expect(deedColumnOf(deeds[0], wednesday)).toBe("planned:tomorrow");
    placeDeed(table, deeds[0], "planned:day", 0, { today: wednesday });
    expect(deedColumnOf(deeds[0], wednesday)).toBe("planned:day");
  });

  it("files a Deed due tomorrow under Tomorrow even when tomorrow starts a new week", () => {
    const sunday = new Date(2026, 11, 13, 10);
    expect(deedColumnOf(dueOn("2026-12-14"), sunday)).toBe("planned:tomorrow");
  });
});

describe("creating a Deed in a column", () => {
  it.each([
    ["planned:tomorrow", { dueOn: "2026-12-10", repeat: "never" }],
    ["planned:week", { dueOn: "2026-12-13", repeat: "never" }],
    ["repeatable:month", { repeat: "month" }],
    ["one-time", { repeat: "never", dueOn: undefined }],
  ] as const)("files a Deed created in %s back into it", (column, fields) => {
    const deeds: Deed[] = [];
    const created = createDeedIn(memoryTable(deeds), "ann", "Read", column, 0, { at: wednesday.toISOString(), today: wednesday });
    expect(created).toMatchObject({ name: "Read", ownerId: "ann", ...fields });
    expect(deedColumnOf(created, wednesday)).toBe(column);
  });
});

describe("moving a Deed on the board", () => {
  function boardOf(deed: Deed) {
    const deeds = [deed];
    const table = memoryTable(deeds);
    const columnNow = () => deedColumnOf(deeds[0], wednesday);
    return { deeds, table, columnNow };
  }

  it("re-places the member's own row both ways, never adding a copy", () => {
    const board = boardOf(deedRow({ repeat: "never" }));
    placeDeed(board.table, board.deeds[0], "repeatable:week", 0, { today: wednesday });
    expect(board.deeds).toHaveLength(1);
    expect(board.columnNow()).toBe("repeatable:week");
    placeDeed(board.table, board.deeds[0], "one-time", 0, { today: wednesday });
    expect(board.deeds).toHaveLength(1);
    expect(board.columnNow()).toBe("one-time");
  });

  it("keeps the bank paying for a copy moved to another list", () => {
    const board = boardOf(deedRow({ repeat: "never", payer: "bank" }));
    placeDeed(board.table, board.deeds[0], "repeatable:day", 0, { today: wednesday });
    expect(board.deeds[0]).toMatchObject({ payer: "bank", repeat: "day" });
  });
});

describe("sortedCards", () => {
  const cardOf = (deed: Deed, standing: DeedStanding = "open"): DeedCard => ({ ...deed, column: "one-time", standing });
  const apple = cardOf(deedRow({ id: "apple", name: "Apple", coin: "bronze", createdAt: "2026-12-02T00:00:00Z", tags: ["chores"] }));
  const cherry = cardOf(deedRow({ id: "cherry", name: "Cherry", coin: "gold", createdAt: "2026-12-03T00:00:00Z", tags: ["art", "chores"] }));
  const banana = cardOf(deedRow({ id: "banana", name: "Banana", coin: "none", createdAt: undefined }));
  const cards = [banana, cherry, apple];
  const latestStepAtByDeedId = new Map([
    ["apple", "2026-12-09T00:00:00Z"],
    ["banana", "2026-12-05T00:00:00Z"],
  ]);
  const idsSortedBy = (sort: Parameters<typeof sortedCards>[1], sorted = cards) =>
    sortedCards(sorted, sort, latestStepAtByDeedId).map((card) => card.id);

  it("keeps the board's own order when sorted manually", () => {
    expect(idsSortedBy("manual")).toEqual(["banana", "cherry", "apple"]);
  });

  it("sorts by name, by price from highest, by newest, and by most recently done", () => {
    expect(idsSortedBy("name")).toEqual(["apple", "banana", "cherry"]);
    expect(idsSortedBy("price")).toEqual(["cherry", "apple", "banana"]);
    expect(idsSortedBy("newest")).toEqual(["cherry", "apple", "banana"]);
    expect(idsSortedBy("recentlyDone")).toEqual(["apple", "banana", "cherry"]);
  });

  it("sorts by first tag, with untagged cards last", () => {
    expect(idsSortedBy("tag")).toEqual(["cherry", "apple", "banana"]);
  });

  it("puts settled cards after open ones whatever the sort", () => {
    const settledApple = cardOf(apple, "finished");
    const skippedBanana = cardOf(banana, "skipped");
    const mixed = [skippedBanana, cherry, settledApple];
    expect(idsSortedBy("manual", mixed)).toEqual(["cherry", "banana", "apple"]);
    expect(idsSortedBy("name", mixed)).toEqual(["cherry", "apple", "banana"]);
  });
});
