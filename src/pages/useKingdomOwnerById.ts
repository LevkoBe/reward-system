import { useMemo } from "react";
import { useRows } from "../data/data";
import { memberName, profileOf } from "../derived/derived";
import { goldenAngleColor } from "../look/look";
import { defaultWarriorSymbol } from "../rules/rules";

export interface KingdomOwner {
  name: string;
  color: string;
  symbol: string;
}

export function useKingdomOwnerById(): Map<string, KingdomOwner> {
  const members = useRows("members");
  const profiles = useRows("profiles");
  return useMemo(
    () =>
      new Map(
        members.map((member, position) => {
          const profile = profileOf(member.id, profiles);
          const owner = {
            name: memberName(member, profiles),
            color: profile?.color || goldenAngleColor(position),
            symbol: profile?.symbol || defaultWarriorSymbol,
          };
          return [member.id, owner];
        }),
      ),
    [members, profiles],
  );
}
