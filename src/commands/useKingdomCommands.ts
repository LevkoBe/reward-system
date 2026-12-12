import { useTable } from "../data/data";
import type { KingdomMap } from "../derived/derived";
import { kingdomNow } from "./kingdomClock";
import { addTargets, planCampaign, settleHome, type KingdomTables } from "./kingdomCommands";

function kingdomTimestamp(): string {
  return kingdomNow().toISOString();
}

export function useKingdomCommands(memberId: string, map: KingdomMap) {
  const tables: KingdomTables = { campaigns: useTable("campaigns") };
  return {
    march: (newTargets: readonly number[]) => addTargets(tables, map, memberId, newTargets, kingdomTimestamp()),
    hold: () => planCampaign(tables, map, memberId, [], kingdomTimestamp()),
    settleHome: (square?: number) => settleHome(tables, map, memberId, square, kingdomTimestamp()),
  };
}
