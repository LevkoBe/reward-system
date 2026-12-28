import type { KingdomCheckpoint, KingdomGame, KingdomOrder, LedgerEntry } from "../../../data/data";
import { tickMs, type BuildingKind, type CoinKind } from "../../../rules/rules";
import type { BoardPoint } from "../Board";
import { checkpointRowsOf } from "../checkpointCodec";
import type { KingdomMap } from "../KingdomMap";
import type { KingdomInputs } from "../playKingdom";
import { scenarioMapOf, scenarioStartMs, type ArmySetup, type WorldSetup } from "../scenarios";

export { marchScenarioHours } from "../scenarios";
import { kingdomBoard } from "../Board";

export { kingdomBoard };

export const game: KingdomGame = { id: "game-1", game: 1, season: "spring", startsAt: new Date(scenarioStartMs).toISOString() };

export function at(point: BoardPoint): number {
  return kingdomBoard.squareAt(point);
}

export function lineOf(from: BoardPoint, to: BoardPoint): BoardPoint[] {
  const stepCount = Math.max(Math.abs(to.x - from.x), Math.abs(to.y - from.y));
  return Array.from({ length: stepCount + 1 }, (_, step) => ({
    x: from.x + Math.sign(to.x - from.x) * step,
    y: from.y + Math.sign(to.y - from.y) * step,
  }));
}

export function mapWith(armies: readonly ArmySetup[], world: WorldSetup = {}): KingdomMap {
  return scenarioMapOf({ armies, world });
}

export function pointsOf(map: KingdomMap, memberId: string): BoardPoint[] {
  return map.squaresOf(memberId).map((square) => kingdomBoard.pointOf(square));
}

let nextId = 0;

function nextRowId(): string {
  return `row-${String(nextId++).padStart(5, "0")}`;
}

export function atHour(hours: number): string {
  return new Date(scenarioStartMs + hours * tickMs).toISOString();
}

function order(memberId: string, fields: Partial<KingdomOrder>, hours: number): KingdomOrder {
  return { id: nextRowId(), memberId, game: 1, kind: "plan", squares: [], at: atHour(hours), ...fields } as KingdomOrder;
}

export function settleOrder(memberId: string, home: BoardPoint, hours = 0): KingdomOrder {
  return order(memberId, { kind: "settle", squares: [at(home)] }, hours);
}

export function planOrder(memberId: string, targets: readonly BoardPoint[], hours: number, fields: Partial<KingdomOrder> = {}): KingdomOrder {
  return order(memberId, { kind: "plan", coin: "all", squares: targets.map(at), ...fields }, hours);
}

export function buildOrder(memberId: string, squares: readonly BoardPoint[], building: BuildingKind, hours: number): KingdomOrder {
  return order(memberId, { kind: "build", squares: squares.map(at), building }, hours);
}

export function earned(memberId: string, coin: CoinKind, amount: number, hours: number): LedgerEntry {
  return { id: nextRowId(), memberId, type: "earn", coin, amount, at: atHour(hours) } as LedgerEntry;
}

export function inputsWith(fields: Partial<KingdomInputs>): KingdomInputs {
  return { game, checkpoints: [], orders: [], ledger: [], ...fields };
}

export function checkpointsOf(map: KingdomMap, dawnHours: number): KingdomCheckpoint[] {
  return checkpointRowsOf(map).map(({ memberId, state }) => ({ id: nextRowId(), game: 1, dawn: atHour(dawnHours), memberId, state }));
}
