import type { Member, Profile } from "../data/data";

export function memberName(member: Member, profiles: readonly Profile[]): string {
  const displayName = profiles.find((profile) => profile.memberId === member.id)?.displayName;
  return displayName || member.name;
}
