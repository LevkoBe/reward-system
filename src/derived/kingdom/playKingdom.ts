import type { KingdomCheckpoint, KingdomGame, KingdomOrder, LedgerEntry, NewRowIn } from "../../data/data";
import {
  replayHourCount,
  tickMs,
  troopKinds,
  type KingdomOrderKind,
  type Troop,
} from "../../rules/rules";
import { kingdomBoard } from "./Board";
import { mapFromCheckpointRows } from "./checkpointCodec";
import { nextDawnHour, playHour } from "./kingdomHours";
import { KingdomMap, type KingdomGameInfo } from "./KingdomMap";
import { nextHourAfter } from "./nextHourAfter";
import { SoldierChangeQueue } from "./soldierChanges";
import { validPriorities, validStrategy } from "./validStrategy";
import { valueOrInserted } from "./valueOrInserted";

export interface KingdomInputs {
  game: KingdomGame;
  checkpoints: readonly KingdomCheckpoint[];
  orders: readonly KingdomOrder[];
  ledger: readonly LedgerEntry[];
}

export type NewKingdomOrder = NewRowIn<"kingdomOrders">;

function isTroop(value: unknown): value is Troop {
  return troopKinds.includes(value as Troop);
}

function applyPriorities(map: KingdomMap, { memberId, priorities }: NewKingdomOrder): void {
  if (priorities) map.setPriorities(memberId, validPriorities(priorities));
}

const applyByOrderKind: Record<KingdomOrderKind, (map: KingdomMap, order: NewKingdomOrder, squares: number[]) => void> = {
  settle: (map, { memberId }, [wantedHome]) => {
    if (wantedHome !== undefined) map.settleHome(memberId, wantedHome);
  },
  plan: (map, order, squares) => {
    const { memberId, coin, strategy } = order;
    if (!isTroop(coin)) return;
    map.setPlan(memberId, coin, { targets: squares, strategy: validStrategy(strategy) });
    applyPriorities(map, order);
  },
  hold: (map, order) => {
    const { memberId, coin, strategy } = order;
    if (!isTroop(coin)) return;
    map.hold(memberId, coin, validStrategy(strategy));
    applyPriorities(map, order);
  },
  follow: (map, { memberId, coin }) => {
    if (isTroop(coin)) map.removePlan(memberId, coin);
  },
  build: (map, { memberId, building }, squares) => {
    if (building === "road" || building === "structure") for (const square of squares) map.build(memberId, square, building);
  },
};

export function carryOutOrder(map: KingdomMap, order: NewKingdomOrder): void {
  const squares = (order.squares ?? []).filter((square) => map.board.isOnBoard(square));
  applyByOrderKind[order.kind]?.(map, order, squares);
}

function applyOrder(map: KingdomMap, order: KingdomOrder): void {
  if (map.winner) return;
  carryOutOrder(map, order);
  map.rememberAppliedOrder(order.id);
}

interface TimedOrder {
  order: KingdomOrder;
  timeMs: number;
}

function ordersToPlay(orders: readonly KingdomOrder[], map: KingdomMap, clockMs: number): TimedOrder[] {
  return orders
    .filter((order) => order.game === map.gameInfo.game && !map.hasApplied(order.id))
    .map((order) => ({ order, timeMs: Math.max(Date.parse(order.at), clockMs) }))
    .filter(({ timeMs }) => Number.isFinite(timeMs))
    .sort((a, b) => a.timeMs - b.timeMs || (a.order.id < b.order.id ? -1 : 1));
}

class KingdomReplay {
  private readonly soldierChanges: SoldierChangeQueue;
  private readonly upcomingOrders: TimedOrder[];
  private clockMs: number;

  constructor(
    private readonly map: KingdomMap,
    { orders, ledger }: Pick<KingdomInputs, "orders" | "ledger">,
    sinceMs: number,
  ) {
    map.keepAppliedOrdersAmong(new Set(orders.map((order) => order.id)));
    this.soldierChanges = new SoldierChangeQueue(ledger, sinceMs);
    this.upcomingOrders = ordersToPlay(orders, map, sinceMs);
    this.clockMs = sinceMs;
  }

  mapAt(timeMs: number): KingdomMap {
    this.playTo(timeMs);
    return this.map.copy();
  }

  finishedAt(timeMs: number): KingdomMap {
    this.playTo(timeMs);
    this.map.setUpcomingChanges(this.soldierChanges.takeBefore(Infinity));
    return this.map;
  }

  private playTo(timeMs: number): void {
    while (this.upcomingOrders.length > 0 && this.upcomingOrders[0].timeMs <= timeMs) {
      const { order, timeMs: orderMs } = this.upcomingOrders.shift()!;
      this.marchTo(orderMs);
      applyOrder(this.map, order);
    }
    this.marchTo(timeMs);
  }

  private marchTo(timeMs: number): void {
    let hour = nextHourAfter(this.clockMs);
    while (hour * tickMs <= timeMs && !this.map.winner) {
      const hourMs = hour * tickMs;
      const hasActed = playHour(this.map, hour, () => this.soldierChanges.takeBefore(hourMs));
      hour = hasActed ? hour + 1 : nextDawnHour(hour);
    }
    this.clockMs = timeMs;
  }
}

function gameInfoOf({ game, season, startsAt }: KingdomGame): KingdomGameInfo {
  return { game, season, startsAtMs: Date.parse(startsAt) };
}

function checkpointDawnsMs(game: KingdomGame, checkpoints: readonly KingdomCheckpoint[]): number[] {
  return checkpoints.filter((checkpoint) => checkpoint.game === game.game).map((checkpoint) => Date.parse(checkpoint.dawn));
}

export function latestCheckpointDawnMs(game: KingdomGame, checkpoints: readonly KingdomCheckpoint[], beforeMs = Infinity): number | undefined {
  const dawns = checkpointDawnsMs(game, checkpoints).filter((dawnMs) => dawnMs <= beforeMs);
  return dawns.length > 0 ? Math.max(...dawns) : undefined;
}

export function checkpointMapOf({ game, checkpoints }: Pick<KingdomInputs, "game" | "checkpoints">, dawnMs: number): KingdomMap {
  const rows = checkpoints.filter((checkpoint) => checkpoint.game === game.game && Date.parse(checkpoint.dawn) === dawnMs);
  return mapFromCheckpointRows(kingdomBoard, gameInfoOf(game), rows);
}

function replayFrom(inputs: KingdomInputs, checkpointDawnMs: number | undefined): KingdomReplay {
  const gameInfo = gameInfoOf(inputs.game);
  if (checkpointDawnMs === undefined) return new KingdomReplay(new KingdomMap(kingdomBoard, gameInfo), inputs, gameInfo.startsAtMs);
  return new KingdomReplay(checkpointMapOf(inputs, checkpointDawnMs), inputs, checkpointDawnMs);
}

function recordedReplayFrom(inputs: KingdomInputs, checkpointDawnMs: number | undefined): KingdomReplay {
  const laterDawnsMs = checkpointDawnsMs(inputs.game, inputs.checkpoints).filter((dawnMs) => checkpointDawnMs !== undefined && dawnMs > checkpointDawnMs);
  if (laterDawnsMs.length === 0) return replayFrom(inputs, checkpointDawnMs);
  const nextCheckpointMap = checkpointMapOf(inputs, Math.min(...laterDawnsMs));
  const orders = inputs.orders.filter((order) => nextCheckpointMap.hasApplied(order.id));
  return replayFrom({ ...inputs, orders }, checkpointDawnMs);
}

function isRecordedAt({ game, checkpoints }: KingdomInputs, timeMs: number): boolean {
  const dawnsMs = checkpointDawnsMs(game, checkpoints);
  return dawnsMs.length === 0 ? timeMs >= Date.parse(game.startsAt) : timeMs >= Math.min(...dawnsMs);
}

export function playKingdom(inputs: KingdomInputs, now: Date): KingdomMap {
  const nowMs = now.getTime();
  return replayFrom(inputs, latestCheckpointDawnMs(inputs.game, inputs.checkpoints, nowMs)).finishedAt(nowMs);
}

export function playKingdomAsOf(inputs: KingdomInputs, time: Date): KingdomMap | undefined {
  const timeMs = time.getTime();
  if (!isRecordedAt(inputs, timeMs)) return undefined;
  return recordedReplayFrom(inputs, latestCheckpointDawnMs(inputs.game, inputs.checkpoints, timeMs)).finishedAt(timeMs);
}

function recordedPastHoursMs(inputs: KingdomInputs, now: Date): number[] {
  const currentHour = Math.floor(now.getTime() / tickMs);
  const pastHoursMs = Array.from({ length: replayHourCount }, (_, index) => (currentHour - replayHourCount + index) * tickMs);
  return pastHoursMs.filter((hourMs) => isRecordedAt(inputs, hourMs));
}

export function hasKingdomPast(inputs: KingdomInputs, now: Date): boolean {
  return recordedPastHoursMs(inputs, now).length > 0;
}

export function pastKingdomMapsOf(inputs: KingdomInputs, now: Date): KingdomMap[] {
  const replayByCheckpointDawn = new Map<number | undefined, KingdomReplay>();
  return recordedPastHoursMs(inputs, now).map((hourMs) => {
    const dawnMs = latestCheckpointDawnMs(inputs.game, inputs.checkpoints, hourMs);
    return valueOrInserted(replayByCheckpointDawn, dawnMs, () => recordedReplayFrom(inputs, dawnMs)).mapAt(hourMs);
  });
}

export function msUntilNextTick(now: Date): number {
  return tickMs - (now.getTime() % tickMs);
}
