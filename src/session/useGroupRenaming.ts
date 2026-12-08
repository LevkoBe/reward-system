import { useRows, useTable } from "../data/data";
import { useGroups } from "./useGroups";

export function useGroupRenaming(): (name: string) => void {
  const { currentGroup, renameGroup } = useGroups();
  const [settings] = useRows("settings");
  const settingsTable = useTable("settings");
  return (name) => {
    if (currentGroup && currentGroup.name !== name)
      renameGroup(currentGroup.id, name);
    if (settings && settings.groupName !== name)
      settingsTable.update(settings.id, { groupName: name });
  };
}
