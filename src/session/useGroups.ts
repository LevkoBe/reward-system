import { useDeviceRows, useDeviceTable, type DeviceGroup, type GroupKind } from "./deviceData";
import type { Side } from "../rules/rules";
import { forgetGroupData, type GroupPlace } from "./groupSource";

function latestOpened<Group extends { openedAt: string }>(
  groups: readonly Group[],
): Group | undefined {
  return groups.reduce<Group | undefined>(
    (latest, group) =>
      latest && latest.openedAt >= group.openedAt ? latest : group,
    undefined,
  );
}

function now(): string {
  return new Date().toISOString();
}

export interface NewGroup {
  name: string;
  kind: GroupKind;
  storageKey: string;
  sheetId?: string;
  currentMemberId?: string;
}

export function useGroups() {
  const groups = useDeviceRows("groups");
  const groupTable = useDeviceTable("groups");
  return {
    groups,
    currentGroup: latestOpened(groups),
    openGroup: (groupId: string) =>
      groupTable.update(groupId, { openedAt: now() }),
    addGroup: (group: NewGroup) =>
      groupTable.insert({ ...group, openedAt: now() }),
    renameGroup: (groupId: string, name: string) =>
      groupTable.update(groupId, { name }),
    removeGroup: (group: GroupPlace & { id: string }) => {
      groupTable.remove(group.id);
      forgetGroupData(group);
    },
    rememberMember: (groupId: string, memberId: string) =>
      groupTable.update(groupId, { currentMemberId: memberId }),
    rememberKingdomSeen: (groupId: string, seenAt: string) =>
      groupTable.update(groupId, { kingdomSeenAt: seenAt }),
    rememberRewardsSeen: (group: DeviceGroup, memberId: string, seenAt: string) =>
      groupTable.update(group.id, {
        rewardsSeenAtByMemberId: { ...group.rewardsSeenAtByMemberId, [memberId]: seenAt },
      }),
    rememberNoticesSeen: (group: DeviceGroup, memberId: string, noticeIds: string[]) =>
      groupTable.update(group.id, {
        seenNoticeIdsByMemberId: { ...group.seenNoticeIdsByMemberId, [memberId]: noticeIds },
      }),
    rememberFilters: (group: DeviceGroup, memberId: string, side: Side, filters: object) =>
      groupTable.update(group.id, {
        filtersByMemberId: { ...group.filtersByMemberId, [memberId]: { ...group.filtersByMemberId?.[memberId], [side]: filters } },
      }),
  };
}
