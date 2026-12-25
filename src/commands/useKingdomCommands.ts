import { useTable } from "../data/data";
import type { KingdomMap } from "../derived/derived";
import { kingdomCommandsOf, type KingdomCommands } from "./kingdomCommands";

export function useKingdomCommands(memberId: string, map: KingdomMap): KingdomCommands {
  return kingdomCommandsOf({ kingdomOrders: useTable("kingdomOrders") }, map, memberId);
}
