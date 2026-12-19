import { useMemo } from "react";
import { useRows } from "../data/data";
import { memberName } from "../derived/derived";

export function usePlayerItems() {
  const members = useRows("members");
  const profiles = useRows("profiles");
  return useMemo(
    () =>
      members
        .filter((member) => member.role === "player")
        .map((member) => ({ value: member.id, label: memberName(member, profiles) })),
    [members, profiles],
  );
}
