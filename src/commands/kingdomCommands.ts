import { randomItem } from "@levkobe/c7one-dev";
import type { KingdomMap, MarchOrder } from "../derived/derived";
import type { BuildingKind, CoinKind } from "../rules/rules";
import type { NewRowIn } from "../data/data";
import { now } from "./writers";

export interface KingdomTables {
  kingdomOrders: { insert: (order: NewRowIn<"kingdomOrders">) => unknown };
}

function writeTroopOrder(tables: KingdomTables, map: KingdomMap, memberId: string, kind: "plan" | "hold", { troop, targets, strategy, priorities }: MarchOrder, at: string): boolean {
  if (map.needsHome(memberId) || map.winner) return false;
  const { game } = map.gameInfo;
  tables.kingdomOrders.insert({ memberId, game, kind, squares: [...targets], coin: troop, strategy, priorities, at });
  return true;
}

export function march(tables: KingdomTables, map: KingdomMap, memberId: string, order: MarchOrder, at = now()): boolean {
  return writeTroopOrder(tables, map, memberId, "plan", { ...order, ...map.planAfterMarch(memberId, order) }, at);
}

export function hold(tables: KingdomTables, map: KingdomMap, memberId: string, order: Omit<MarchOrder, "targets">, at = now()): boolean {
  return writeTroopOrder(tables, map, memberId, "hold", { ...order, targets: [] }, at);
}

export function rejoinTheRest(tables: KingdomTables, map: KingdomMap, memberId: string, coin: CoinKind, at = now()): boolean {
  if (!map.planByTroopOf(memberId).has(coin) || map.winner) return false;
  tables.kingdomOrders.insert({ memberId, game: map.gameInfo.game, kind: "follow", squares: [], coin, at });
  return true;
}

export function build(
  tables: KingdomTables,
  map: KingdomMap,
  memberId: string,
  squares: readonly number[],
  building: BuildingKind,
  at = now(),
): boolean {
  const ownSquares = [...new Set(squares)].filter((square) => map.isHeldBy(memberId, square) && !map.roadCoinOn(square) && !map.structureOn(square));
  if (ownSquares.length === 0 || map.winner) return false;
  tables.kingdomOrders.insert({ memberId, game: map.gameInfo.game, kind: "build", squares: ownSquares, building, at });
  return true;
}

export function settleHome(tables: KingdomTables, map: KingdomMap, memberId: string, wantedSquare?: number, at = now()): boolean {
  if (!map.needsHome(memberId) || map.winner) return false;
  const vacantSquares = map.vacantSquares();
  const home = wantedSquare ?? (vacantSquares.length > 0 ? randomItem(vacantSquares) : undefined);
  if (home === undefined) return false;
  tables.kingdomOrders.insert({ memberId, game: map.gameInfo.game, kind: "settle", squares: [home], at });
  return true;
}

export function kingdomCommandsOf(tables: KingdomTables, map: KingdomMap, memberId: string) {
  return {
    march: (order: MarchOrder) => march(tables, map, memberId, order),
    hold: (order: Omit<MarchOrder, "targets">) => hold(tables, map, memberId, order),
    rejoinTheRest: (coin: CoinKind) => rejoinTheRest(tables, map, memberId, coin),
    build: (squares: readonly number[], building: BuildingKind) => build(tables, map, memberId, squares, building),
    settleHome: (square?: number) => settleHome(tables, map, memberId, square),
  };
}

export type KingdomCommands = ReturnType<typeof kingdomCommandsOf>;
