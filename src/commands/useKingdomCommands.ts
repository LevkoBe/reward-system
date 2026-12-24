import { useTable } from "../data/data";
import type { KingdomMap } from "../derived/derived";
import type { BuildingKind } from "../rules/rules";
import { build, hold, march, settleHome, type KingdomTables, type MarchOrder } from "./kingdomCommands";

export function useKingdomCommands(memberId: string, map: KingdomMap) {
  const tables: KingdomTables = { kingdomOrders: useTable("kingdomOrders") };
  return {
    march: (order: MarchOrder) => march(tables, map, memberId, order),
    hold: (order: Omit<MarchOrder, "targets">) => hold(tables, map, memberId, order),
    build: (squares: readonly number[], building: BuildingKind) => build(tables, map, memberId, squares, building),
    settleHome: (square?: number) => settleHome(tables, map, memberId, square),
  };
}
