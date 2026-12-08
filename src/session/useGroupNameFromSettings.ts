import { useEffect } from "react";
import { useRows } from "../data/data";
import { useGroups } from "./useGroups";

export function useGroupNameFromSettings(): void {
  const [settings] = useRows("settings");
  const { currentGroup, renameGroup } = useGroups();
  const groupName = settings?.groupName;
  useEffect(() => {
    if (currentGroup && groupName && currentGroup.name !== groupName)
      renameGroup(currentGroup.id, groupName);
  }, [currentGroup, groupName, renameGroup]);
}
