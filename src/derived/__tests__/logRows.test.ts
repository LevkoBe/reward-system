import { describe, expect, it } from "vitest";
import type { Deed, ItemEdit } from "../../data/data";
import { claim, removeDeed } from "../../commands/commands";
import { deedRow, memoryGroup, memoryTable, nextTime } from "../../commands/__tests__/memoryGroup";
import { bankPriceLookupOf, logRowsOf, worksheetOf } from "../derived";

const ann = "ann";

function paidDay() {
  const group = memoryGroup();
  const deeds: Deed[] = [
    deedRow({ id: "read", name: "Read", coin: "silver", ownerId: ann }),
    deedRow({ id: "run", name: "Run", coin: "gold", ownerId: ann }),
  ];
  const [read, run] = deeds;
  claim(group.tables, group.records(), ann, read, 1, nextTime());
  claim(group.tables, group.records(), ann, read, 1, nextTime());
  claim(group.tables, group.records(), ann, run, 1, nextTime());
  const logRows = (itemEdits: ItemEdit[] = []) =>
    logRowsOf({
      ledger: group.ledger,
      itemEdits,
      submissions: group.submissions,
      deeds,
      earnRecords: group.records(),
      priceOfDeed: bankPriceLookupOf(deeds),
    });
  return { group, deeds, read, run, logRows };
}

describe("the log", () => {
  it("explains a payout with the deeds of its submission, even without any per-deed review", () => {
    const { group, deeds, logRows } = paidDay();
    group.reviewBatch(ann, deeds, "approved");
    const [earnRow] = logRows();
    expect(earnRow.type).toBe("earn");
    expect(earnRow.prices).toEqual([{ count: 1, coin: "gold" }, { count: 2, coin: "silver" }]);
    expect(earnRow.lines.map((line) => [line.deed?.name, line.netCount, line.isDeclined])).toEqual([
      ["Read", 2, false],
      ["Run", 1, false],
    ]);
  });

  it("shows which deeds the mentor declined, with the note, in one row per submission", () => {
    const { group, deeds, run, logRows } = paidDay();
    const declinedLines = [{ claims: group.claims.filter((row) => row.deedId === run.id), note: "Not today" }];
    group.reviewBatch(ann, deeds, "approved", { declinedLines });
    const rows = logRows();
    expect(rows).toHaveLength(1);
    expect(rows[0].prices).toEqual([{ count: 2, coin: "silver" }]);
    expect(rows[0].lines.map((line) => [line.deed?.name, line.isDeclined, line.note])).toEqual([
      ["Read", false, undefined],
      ["Run", true, "Not today"],
    ]);
  });

  it("lists the mentor's edits of a player's items next to the money", () => {
    const { group, deeds, logRows } = paidDay();
    group.reviewBatch(ann, deeds, "approved");
    const edit = { id: "edit", itemTable: "deeds", itemId: "read", ownerId: ann, name: "Read", at: nextTime() } as ItemEdit;
    const rows = logRows([edit]);
    expect(rows.map((row) => [row.type, row.memberId, row.note])).toEqual([
      ["edit", ann, "Read"],
      ["earn", ann, undefined],
    ]);
  });

  it("keeps naming a paid deed after the player deletes it, because the deed is only archived", () => {
    const { group, deeds, read, logRows } = paidDay();
    group.reviewBatch(ann, deeds, "approved");
    removeDeed(memoryTable(deeds), read, group.claims);
    expect(deeds.find((deed) => deed.id === read.id)).toMatchObject({ archived: true });
    expect(worksheetOf(deeds, ann).map((deed) => deed.name)).toEqual(["Run"]);
    expect(logRows()[0].lines.map((line) => line.deed?.name)).toEqual(["Read", "Run"]);
  });

  it("removes a deed that was never claimed", () => {
    const deeds = [deedRow({ id: "idle", ownerId: ann })];
    removeDeed(memoryTable(deeds), deeds[0], []);
    expect(deeds).toEqual([]);
  });
});
