import { inviteMember } from "@levkobe/c7one-dev/data-sheets";
import { useReadEveryTable, useTable, type Member, type TableName } from "../data/data";
import { useSheetsSource } from "../session/session";
import { memberOwnedTableNames, replaceMember } from "./memberCommands";

export function useMemberRestart() {
  const readEveryTable = useReadEveryTable();
  const source = useSheetsSource();
  const members = useTable("members");
  const profiles = useTable("profiles");
  const writerByTable = Object.fromEntries(memberOwnedTableNames.map((tableName) => [tableName, useTable(tableName)]));
  const removeRow = (tableName: TableName, id: string) => writerByTable[tableName].remove(id);

  const inviteBeforeTheirTabsAreWritten = async (replacement: Member) => {
    if (!source || !replacement.email) return;
    try {
      await inviteMember(source, replacement.email, replacement.id);
    } catch (error) {
      members.remove(replacement.id);
      throw error;
    }
  };

  return async (member: Member) => {
    const { name, email, role } = member;
    const replacement = members.insert({ name, email, role });
    await inviteBeforeTheirTabsAreWritten(replacement);
    replaceMember({ members, profiles, removeRow }, readEveryTable(), member, replacement);
  };
}
