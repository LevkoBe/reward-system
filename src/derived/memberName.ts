import type { Member, Profile } from "../data/data";

export function profileOf(
  memberId: string,
  profiles: readonly Profile[],
): Profile | undefined {
  return profiles.find((profile) => profile.memberId === memberId);
}

export function memberName(
  member: Member,
  profiles: readonly Profile[],
): string {
  return profileOf(member.id, profiles)?.displayName || member.name;
}
