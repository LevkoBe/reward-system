import type { StoredTable } from "@levkobe/c7one-dev/data";
import type { TransferContent, TransferNode } from "@levkobe/c7one-dev";
import type { RowsByTable } from "../commands/commands";
import type { LedgerEntry, TableName } from "../data/data";
import { sponsoredRequestIdOf } from "../derived/derived";

export const progressPartNames = ["deedsDone", "achievementsEarned", "coinsAndOrders", "kingdom"] as const;
export type ProgressPartName = (typeof progressPartNames)[number];

type RowFilter = (row: { id: string }) => boolean;
type RowFilterByTable = Partial<Record<TableName, RowFilter>>;

export interface TableCopies {
  copyTable: (tableName: TableName) => StoredTable;
  restoreTable: (tableName: TableName, copy: StoredTable, isReplaced: RowFilter) => void;
}

interface ProgressContent {
  groupId: string;
  copyByTable: Partial<Record<TableName, StoredTable>>;
}

const everyRow: RowFilter = () => true;

function isPayOfDeeds(entry: LedgerEntry, deedRequestIds: ReadonlySet<string>): boolean {
  if (entry.achievementId !== undefined) return false;
  const isPaidForDeed = entry.type === "earn" || entry.type === "bonus";
  return isPaidForDeed || (entry.requestId !== undefined && deedRequestIds.has(sponsoredRequestIdOf(entry.requestId)));
}

function rowFiltersByPart({ claims, submissions }: RowsByTable): Record<ProgressPartName, RowFilterByTable> {
  const deedRequestIds = new Set([...claims, ...submissions].map(({ id }) => id));
  const isDeedReview = (row: object) => deedRequestIds.has((row as { requestId: string }).requestId);
  const isAchievementBonus = (row: object) => (row as LedgerEntry).achievementId !== undefined;
  const isDeedPay = (row: object) => isPayOfDeeds(row as LedgerEntry, deedRequestIds);
  return {
    deedsDone: {
      submissions: everyRow,
      claims: everyRow,
      stepTicks: everyRow,
      rolls: everyRow,
      reviews: isDeedReview,
      sponsorReviews: isDeedReview,
      ledger: isDeedPay,
    },
    achievementsEarned: { ledger: isAchievementBonus },
    coinsAndOrders: {
      orders: everyRow,
      offers: everyRow,
      acceptances: everyRow,
      exchanges: everyRow,
      reviews: (row) => !isDeedReview(row),
      sponsorReviews: (row) => !isDeedReview(row),
      ledger: (row) => !isAchievementBonus(row) && !isDeedPay(row),
    },
    kingdom: {
      campaigns: everyRow,
      kingdomGames: everyRow,
      kingdomOrders: everyRow,
      kingdomCheckpoints: everyRow,
      trophies: everyRow,
    },
  };
}

function filtersOf(partName: ProgressPartName, rowsByTable: RowsByTable): [TableName, RowFilter][] {
  return Object.entries(rowFiltersByPart(rowsByTable)[partName]) as [TableName, RowFilter][];
}

export function copyProgress(
  partName: ProgressPartName,
  { copyTable }: Pick<TableCopies, "copyTable">,
  rowsByTable: RowsByTable,
  groupId: string,
): TransferContent | undefined {
  const copyByTable: ProgressContent["copyByTable"] = Object.fromEntries(
    filtersOf(partName, rowsByTable).map(([tableName, isIncluded]) => {
      const { version, data } = copyTable(tableName);
      return [tableName, { version, data: data.filter(isIncluded) }];
    }),
  );
  if (Object.values(copyByTable).every(({ data }) => data.length === 0)) return undefined;
  return { content: { groupId, copyByTable } satisfies ProgressContent };
}

export function restoreProgress(
  partName: ProgressPartName,
  { restoreTable }: Pick<TableCopies, "restoreTable">,
  rowsByTable: RowsByTable,
  { content }: TransferContent,
): void {
  const { copyByTable } = content as ProgressContent;
  for (const [tableName, isReplaced] of filtersOf(partName, rowsByTable)) {
    const copy = copyByTable[tableName];
    if (copy) restoreTable(tableName, copy, isReplaced);
  }
}

export function isProgressOfGroup({ nodes = [] }: TransferNode, groupId: string): boolean {
  return nodes.every(({ content }) => (content as ProgressContent).groupId === groupId);
}
