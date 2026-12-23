import { useRows, type Member } from "../data/data";
import { isMentor } from "../derived/derived";
import type { GroupKind } from "./deviceData";
import { useSignedInEmail } from "./groupSource";
import { useGroups } from "./useGroups";

interface MemberChoice {
  members: readonly Member[];
  rememberedId: string | undefined;
  email: string | undefined;
}

function isSameEmail(
  first: string | undefined,
  second: string | undefined,
): boolean {
  return (
    first !== undefined &&
    second !== undefined &&
    first.toLowerCase() === second.toLowerCase()
  );
}

const currentMemberByKind: Record<
  GroupKind,
  (choice: MemberChoice) => Member | undefined
> = {
  local: ({ members, rememberedId }) =>
    members.find((member) => member.id === rememberedId) ??
    members.find((member) => member.role === "admin"),
  shared: ({ members, email }) =>
    members.find((member) => isSameEmail(member.email, email)),
};

export function useCurrentMember(): Member | undefined {
  const { currentGroup } = useGroups();
  const members = useRows("members");
  const email = useSignedInEmail();
  const kind = currentGroup?.kind ?? "local";
  return currentMemberByKind[kind]({
    members,
    rememberedId: currentGroup?.currentMemberId,
    email,
  });
}

export function useIsMentorView(): boolean {
  const member = useCurrentMember();
  return member !== undefined && isMentor(member);
}
