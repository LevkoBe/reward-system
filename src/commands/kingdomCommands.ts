import { randomItem } from "@levkobe/c7one-dev";
import type { KingdomMap, MarchOrder, PlanAudience } from "../derived/derived";
import type { BuildingKind } from "../rules/rules";
import type { NewRowIn } from "../data/data";
import { now } from "./writers";

export interface KingdomTables {
  kingdomOrders: { insert: (order: NewRowIn<"kingdomOrders">) => unknown };
}

function coinOfAudience(audience: PlanAudience) {
  return audience === "all" ? undefined : audience;
}

function writePlan(tables: KingdomTables, map: KingdomMap, memberId: string, { audience, targets, strategy }: MarchOrder, at: string): boolean {
  if (map.needsHome(memberId) || map.winner) return false;
  const { game } = map.gameInfo;
  tables.kingdomOrders.insert({ memberId, game, kind: "plan", squares: [...targets], coin: coinOfAudience(audience), strategy, at });
  return true;
}

export function march(tables: KingdomTables, map: KingdomMap, memberId: string, order: MarchOrder, at = now()): boolean {
  return writePlan(tables, map, memberId, { audience: order.audience, ...map.planAfterMarch(memberId, order) }, at);
}

export function hold(tables: KingdomTables, map: KingdomMap, memberId: string, order: Omit<MarchOrder, "targets">, at = now()): boolean {
  return writePlan(tables, map, memberId, { ...order, targets: [] }, at);
}

export function build(
  tables: KingdomTables,
  map: KingdomMap,
  memberId: string,
  squares: readonly number[],
  building: BuildingKind,
  at = now(),
): boolean {
  const ownSquares = squares.filter((square) => map.isHeldBy(memberId, square) && !map.roadCoinOn(square) && !map.structureOn(square));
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
    build: (squares: readonly number[], building: BuildingKind) => build(tables, map, memberId, squares, building),
    settleHome: (square?: number) => settleHome(tables, map, memberId, square),
  };
}

export type KingdomCommands = ReturnType<typeof kingdomCommandsOf>;
