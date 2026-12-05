import { LocalSource } from "@levkobe/c7one-dev/data";
import { useDeviceRows, useDeviceTable } from "./deviceData";

function latestOpened<Group extends { openedAt: string }>(groups: readonly Group[]): Group | undefined {
  return groups.reduce<Group | undefined>(
    (latest, group) => (latest && latest.openedAt >= group.openedAt ? latest : group),
    undefined,
  );
}

function now(): string {
  return new Date().toISOString();
}

export interface NewLocalGroup {
  name: string;
  storageKey: string;
  currentMemberId: string;
}

export function useGroups() {
  const groups = useDeviceRows("groups");
  const groupTable = useDeviceTable("groups");
  return {
    groups,
    currentGroup: latestOpened(groups),
    openGroup: (groupId: string) => groupTable.update(groupId, { openedAt: now() }),
    addLocalGroup: (group: NewLocalGroup) => groupTable.insert({ ...group, kind: "local", openedAt: now() }),
    renameGroup: (groupId: string, name: string) => groupTable.update(groupId, { name }),
    removeGroup: (group: { id: string; storageKey: string }) => {
      groupTable.remove(group.id);
      new LocalSource(group.storageKey).clear();
    },
    rememberMember: (groupId: string, memberId: string) => groupTable.update(groupId, { currentMemberId: memberId }),
  };
}
