import { useRows, type Member } from "../data/data";
import { useGroups } from "./useGroups";

export function useCurrentMember(): Member | undefined {
  const { currentGroup } = useGroups();
  const members = useRows("members");
  const remembered = members.find((member) => member.id === currentGroup?.currentMemberId);
  return remembered ?? members.find((member) => member.role === "admin");
}
