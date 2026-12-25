import { describe, expect, it } from "vitest";
import type { RowsByTable } from "../../commands/commands";
import type { TableName } from "../../data/data";
import { copyProgress, isProgressOfGroup, progressPartNames, restoreProgress, type ProgressPartName, type TableCopies } from "../progressCopy";

type TestRow = { id: string } & Record<string, unknown>;

const sourceRowsByTable: Record<string, TestRow[]> = {
  submissions: [{ id: "submission" }],
  claims: [{ id: "claim" }],
  stepTicks: [],
  rolls: [],
  orders: [{ id: "order" }],
  offers: [],
  acceptances: [],
  exchanges: [],
  sponsorReviews: [{ id: "claimSponsorReview", requestId: "claim" }],
  reviews: [
    { id: "submissionReview", requestId: "submission" },
    { id: "orderReview", requestId: "order" },
  ],
  ledger: [
    { id: "earned", type: "earn", requestId: "submission" },
    { id: "streakBonus", type: "bonus", requestId: "streak:deed" },
    { id: "sponsorPaid", type: "transfer", requestId: "sponsor:claim" },
    { id: "achievementBonus", type: "bonus", achievementId: "hero" },
    { id: "spent", type: "spend", requestId: "order" },
    { id: "adjusted", type: "adjustment" },
  ],
  campaigns: [],
  kingdomGames: [{ id: "game" }],
  kingdomOrders: [],
  kingdomCheckpoints: [],
  trophies: [],
};

function memoryCopies(rowsByTable: Record<string, TestRow[]>): TableCopies {
  return {
    copyTable: (tableName) => ({ version: 1, data: rowsByTable[tableName] }),
    restoreTable: (tableName, copy, isReplaced) => {
      rowsByTable[tableName] = [...rowsByTable[tableName].filter((row) => !isReplaced(row)), ...(copy.data as TestRow[])];
    },
  };
}

const idsIn = (rows: readonly TestRow[]) => rows.map(({ id }) => id);

function ledgerIdsOf(partName: ProgressPartName) {
  const copied = copyProgress(partName, memoryCopies(sourceRowsByTable), sourceRowsByTable as unknown as RowsByTable, "group");
  const { copyByTable } = copied!.content as { copyByTable: Partial<Record<TableName, { data: TestRow[] }>> };
  return idsIn(copyByTable.ledger?.data ?? []);
}

describe("progress parts", () => {
  it("splits the ledger between the parts, each entry in exactly one", () => {
    expect(ledgerIdsOf("deedsDone")).toEqual(["earned", "streakBonus", "sponsorPaid"]);
    expect(ledgerIdsOf("achievementsEarned")).toEqual(["achievementBonus"]);
    expect(ledgerIdsOf("coinsAndOrders")).toEqual(["spent", "adjusted"]);
  });

  it("replaces only the restored part, and leaves the others as they are now", () => {
    const deedsDone = copyProgress("deedsDone", memoryCopies(sourceRowsByTable), sourceRowsByTable as unknown as RowsByTable, "group")!;
    const now: Record<string, TestRow[]> = {
      ...sourceRowsByTable,
      claims: [{ id: "newClaim" }],
      submissions: [{ id: "newSubmission" }],
      reviews: [{ id: "newSubmissionReview", requestId: "newSubmission" }, { id: "newOrderReview", requestId: "newOrder" }],
      ledger: [{ id: "newEarned", type: "earn", requestId: "newSubmission" }, { id: "newSpent", type: "spend", requestId: "newOrder" }],
    };
    restoreProgress("deedsDone", memoryCopies(now), now as unknown as RowsByTable, JSON.parse(JSON.stringify(deedsDone)));
    expect(idsIn(now.claims)).toEqual(["claim"]);
    expect(idsIn(now.reviews)).toEqual(["newOrderReview", "submissionReview"]);
    expect(idsIn(now.ledger)).toEqual(["newSpent", "earned", "streakBonus", "sponsorPaid"]);
  });

  it("brings everything back when all parts are restored in turn", () => {
    const copies = progressPartNames.map((partName) => ({
      partName,
      copied: copyProgress(partName, memoryCopies(sourceRowsByTable), sourceRowsByTable as unknown as RowsByTable, "group")!,
    }));
    const now: Record<string, TestRow[]> = Object.fromEntries(Object.keys(sourceRowsByTable).map((tableName) => [tableName, []]));
    now.claims = [{ id: "newClaim" }];
    now.reviews = [{ id: "newClaimReview", requestId: "newClaim" }];
    for (const { partName, copied } of copies) restoreProgress(partName, memoryCopies(now), now as unknown as RowsByTable, copied);
    for (const [tableName, rows] of Object.entries(sourceRowsByTable)) expect(idsIn(now[tableName]).sort()).toEqual(idsIn(rows).sort());
  });

  it("knows whether the file came from this group", () => {
    const node = { name: "progress", label: "Progress", nodes: [{ name: "kingdom", label: "Kingdom", content: { groupId: "group", copyByTable: {} } }] };
    expect(isProgressOfGroup(node, "group")).toBe(true);
    expect(isProgressOfGroup(node, "other")).toBe(false);
  });
});
