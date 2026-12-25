import { createContext, useContext, useMemo } from "react";
import { useRows, type Profile } from "../data/data";
import { memberName, profileOf } from "../derived/derived";
import { goldenAngleColor } from "../look/look";
import { coinKinds, defaultWarriorSymbolByCoin, warriorSymbolFieldOf, type CoinKind } from "../rules/rules";

export interface KingdomOwner {
  name: string;
  color: string;
  symbolByCoin: Record<CoinKind, string>;
}

export const KingdomOwnerByIdContext = createContext<Map<string, KingdomOwner> | undefined>(undefined);

export function symbolByCoinOf(profile?: Profile): Record<CoinKind, string> {
  const symbolOf = (coin: CoinKind) => profile?.[warriorSymbolFieldOf(coin)] || defaultWarriorSymbolByCoin[coin];
  return Object.fromEntries(coinKinds.map((coin) => [coin, symbolOf(coin)])) as Record<CoinKind, string>;
}

function useMemberOwnerById(): Map<string, KingdomOwner> {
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
            symbolByCoin: symbolByCoinOf(profile),
          };
          return [member.id, owner];
        }),
      ),
    [members, profiles],
  );
}

export function useKingdomOwnerById(): Map<string, KingdomOwner> {
  const memberOwnerById = useMemberOwnerById();
  return useContext(KingdomOwnerByIdContext) ?? memberOwnerById;
}
