import { profileOf } from "../derived/derived";
import { schema, type Member, type TableName, type useReadEveryTable } from "../data/data";
import type { WriterOf } from "./writers";

export type RowsByTable = ReturnType<ReturnType<typeof useReadEveryTable>>;

interface MemberRestartTables {
  members: Pick<WriterOf<"members">, "insert" | "remove">;
  profiles: Pick<WriterOf<"profiles">, "insert">;
  removeRow: (tableName: TableName, id: string) => void;
}

const ownerFieldByTable = (Object.keys(schema) as TableName[]).flatMap((tableName) => {
  const { ownedBy, appendOnly } = schema[tableName].options;
  return ownedBy && !appendOnly ? [[tableName, ownedBy] as const] : [];
});

export const memberOwnedTableNames = ownerFieldByTable.map(([tableName]) => tableName);

function copyProfile(tables: MemberRestartTables, rowsByTable: RowsByTable, fromMemberId: string, toMemberId: string): void {
  const { displayName, avatar, symbol, color } = profileOf(fromMemberId, rowsByTable.profiles) ?? {};
  tables.profiles.insert({ memberId: toMemberId, displayName, avatar, symbol, color });
}

function removeOwnedRows(tables: MemberRestartTables, rowsByTable: RowsByTable, memberId: string): void {
  for (const [tableName, ownerField] of ownerFieldByTable) {
    const rows: readonly Record<string, unknown>[] = rowsByTable[tableName];
    for (const row of rows.filter((candidate) => candidate[ownerField] === memberId)) tables.removeRow(tableName, String(row.id));
  }
}

export function restartMember(tables: MemberRestartTables, rowsByTable: RowsByTable, member: Member): Member {
  const { name, email, role } = member;
  const restarted = tables.members.insert({ name, email, role });
  copyProfile(tables, rowsByTable, member.id, restarted.id);
  removeOwnedRows(tables, rowsByTable, member.id);
  tables.members.remove(member.id);
  return restarted;
}
