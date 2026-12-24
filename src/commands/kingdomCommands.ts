import { randomItem } from "@levkobe/c7one-dev";
import type { KingdomMap, PlanAudience } from "../derived/derived";
import type { BuildingKind, Strategy } from "../rules/rules";
import { now, type WriterOf } from "./writers";

export interface KingdomTables {
  kingdomOrders: Pick<WriterOf<"kingdomOrders">, "insert">;
}

export interface MarchOrder {
  audience: PlanAudience;
  targets: readonly number[];
  strategy: Strategy;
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
  const plannedTargets = map.planByAudienceOf(memberId).get(order.audience)?.targets ?? [];
  const targets = [...new Set([...plannedTargets, ...order.targets])];
  return writePlan(tables, map, memberId, { ...order, targets }, at);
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
