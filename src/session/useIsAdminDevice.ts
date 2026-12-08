import type { Member } from "../data/data";
import type { GroupKind } from "./deviceData";
import { useCurrentMember } from "./useCurrentMember";
import { useGroups } from "./useGroups";

const isAdminDeviceByKind: Record<
  GroupKind,
  (member: Member | undefined) => boolean
> = {
  local: () => true,
  shared: (member) => member?.role === "admin",
};

export function useIsAdminDevice(): boolean {
  const { currentGroup } = useGroups();
  const member = useCurrentMember();
  return isAdminDeviceByKind[currentGroup?.kind ?? "local"](member);
}
