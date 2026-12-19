import { useReadEveryTable, useTable, type Member, type TableName } from "../data/data";
import { memberOwnedTableNames, restartMember } from "./memberCommands";

export function useMemberRestart() {
  const readEveryTable = useReadEveryTable();
  const members = useTable("members");
  const profiles = useTable("profiles");
  const writerByTable = Object.fromEntries(memberOwnedTableNames.map((tableName) => [tableName, useTable(tableName)]));
  const removeRow = (tableName: TableName, id: string) => writerByTable[tableName].remove(id);
  return (member: Member) => restartMember({ members, profiles, removeRow }, readEveryTable(), member);
}
