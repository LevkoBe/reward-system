import type { ComponentType } from "react";
import { SignInButton } from "@levkobe/c7one-dev/data-sheets";
import type { GroupKind } from "./deviceData";
import { GroupSwitch } from "./GroupSwitch";
import { ProfileSwitch } from "./ProfileSwitch";
import { SyncStatus } from "./SyncStatus";
import { useGroups } from "./useGroups";

function SharedGroupActions() {
  return (
    <>
      <SyncStatus />
      <SignInButton />
    </>
  );
}

const memberActionsByKind: Record<GroupKind, ComponentType> = {
  local: ProfileSwitch,
  shared: SharedGroupActions,
};

export function GroupHeaderActions() {
  const { currentGroup } = useGroups();
  const MemberActions = memberActionsByKind[currentGroup?.kind ?? "local"];
  return (
    <>
      <GroupSwitch />
      <MemberActions />
    </>
  );
}
