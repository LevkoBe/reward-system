import { useMemo } from "react";
import { useRows } from "../data/data";
import { memberName } from "../derived/derived";

export function useMemberNameById(): Map<string, string> {
  const members = useRows("members");
  const profiles = useRows("profiles");
  return useMemo(
    () =>
      new Map(
        members.map((member) => [member.id, memberName(member, profiles)]),
      ),
    [members, profiles],
  );
}
