import type { ComponentType } from "react";
import { LocaleSelect, RandomizeButton } from "@levkobe/c7one-dev";
import { SignInButton } from "@levkobe/c7one-dev/data-sheets";
import type { GroupKind } from "./deviceData";
import { seedLocales } from "../i18n/i18n";
import { GroupSwitch } from "./GroupSwitch";
import { HelpButton } from "./HelpButton";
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

export function GroupHeaderControls() {
  const { currentGroup } = useGroups();
  const MemberActions = memberActionsByKind[currentGroup?.kind ?? "local"];
  return (
    <>
      <GroupSwitch />
      <MemberActions />
      <LocaleSelect locales={seedLocales} />
    </>
  );
}

export function GroupHeaderActions() {
  return (
    <>
      <RandomizeButton variant="ghost" size="sm" />
      <HelpButton />
    </>
  );
}
