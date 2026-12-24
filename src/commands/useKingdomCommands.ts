import { useTable } from "../data/data";
import type { KingdomMap } from "../derived/derived";
import type { ForcedEventKind } from "../rules/rules";
import { addTargets, forceEvent, planCampaign, settleHome, type KingdomTables } from "./kingdomCommands";

export function useKingdomCommands(memberId: string, map: KingdomMap) {
  const tables: KingdomTables = { campaigns: useTable("campaigns") };
  return {
    march: (newTargets: readonly number[]) => addTargets(tables, map, memberId, newTargets),
    hold: () => planCampaign(tables, map, memberId, []),
    settleHome: (square?: number) => settleHome(tables, map, memberId, square),
    forceEvent: (kind: ForcedEventKind) => forceEvent(tables, memberId, kind),
  };
}
