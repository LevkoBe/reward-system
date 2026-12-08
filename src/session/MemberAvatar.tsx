import { Avatar, type AvatarSize } from "@levkobe/c7one-dev";
import { useRows, type Member } from "../data/data";
import { memberName, profileOf } from "../derived/derived";

export function MemberAvatar({
  member,
  size = "sm",
}: {
  member: Member;
  size?: AvatarSize;
}) {
  const profiles = useRows("profiles");
  return (
    <Avatar
      src={profileOf(member.id, profiles)?.avatar}
      alt={memberName(member, profiles)}
      size={size}
    />
  );
}
