import type { KingdomCheckpoint, KingdomGame, KingdomOrder, LedgerEntry } from "../../data/data";
import {
  coinKinds,
  contactKinds,
  dayMs,
  defaultStrategy,
  goalKinds,
  tickMs,
  type KingdomOrderKind,
  type Strategy,
} from "../../rules/rules";
import { kingdomBoard } from "./Board";
import { mapFromCheckpointRows } from "./checkpointCodec";
import { HourMarch } from "./HourMarch";
import { KingdomMap, type KingdomGameInfo } from "./KingdomMap";
import { nextHourAfter } from "./nextHourAfter";
import { SoldierChangeQueue } from "./soldierChanges";

export interface KingdomInputs {
  game: KingdomGame;
  checkpoints: readonly KingdomCheckpoint[];
  orders: readonly KingdomOrder[];
  ledger: readonly LedgerEntry[];
}

const hoursPerDay = dayMs / tickMs;

function nextDawnHour(hour: number): number {
  return (Math.floor(hour / hoursPerDay) + 1) * hoursPerDay;
}

function choiceOr<Choice>(choices: readonly Choice[], value: unknown, fallback: Choice): Choice {
  return choices.includes(value as Choice) ? (value as Choice) : fallback;
}

function wholeCountOr(value: unknown, fallback: number): number {
  return typeof value === "number" && Number.isInteger(value) && value >= 0 ? value : fallback;
}

function validStrategy(stored: Partial<Strategy> | undefined): Strategy {
  return {
    goal: choiceOr(goalKinds, stored?.goal, defaultStrategy.goal),
    contact: choiceOr(contactKinds, stored?.contact, defaultStrategy.contact),
    garrison: wholeCountOr(stored?.garrison, defaultStrategy.garrison),
  };
}

const applyByOrderKind: Record<KingdomOrderKind, (map: KingdomMap, order: KingdomOrder, squares: number[]) => void> = {
  settle: (map, { memberId }, [wantedHome]) => {
    if (wantedHome !== undefined) map.settleHome(memberId, wantedHome);
  },
  plan: (map, { memberId, coin, strategy }, squares) => {
    const audience = choiceOr([...coinKinds, "all" as const], coin, "all");
    map.setPlan(memberId, audience, { targets: [...new Set(squares)], strategy: validStrategy(strategy) });
  },
  build: (map, { memberId, building }, squares) => {
    if (building === "road" || building === "structure") for (const square of squares) map.build(memberId, square, building);
  },
};

function applyOrder(map: KingdomMap, order: KingdomOrder): void {
  if (map.winner) return;
  const squares = (order.squares ?? []).filter((square) => map.board.isOnBoard(square));
  applyByOrderKind[order.kind]?.(map, order, squares);
  map.rememberAppliedOrder(order.id);
}

class KingdomReplay {
  private readonly soldierChanges: SoldierChangeQueue;

  constructor(
    readonly map: KingdomMap,
    ledger: readonly LedgerEntry[],
    sinceMs: number,
  ) {
    this.soldierChanges = new SoldierChangeQueue(ledger, sinceMs);
  }

  advance(fromMs: number, toMs: number): void {
    let hour = nextHourAfter(fromMs);
    while (hour * tickMs <= toMs && !this.map.winner) {
      if (hour % hoursPerDay === 0) this.dawn(hour * tickMs);
      const hasActed = new HourMarch(this.map, hour).run();
      this.map.declareWinnerIfAny(hour * tickMs);
      hour = hasActed ? hour + 1 : nextDawnHour(hour);
    }
  }

  finished(): KingdomMap {
    this.map.setUpcomingChanges(this.soldierChanges.takeBefore(Infinity));
    return this.map;
  }

  private dawn(dawnMs: number): void {
    const changeByMember = this.soldierChanges.takeBefore(dawnMs);
    for (const memberId of this.map.memberIds()) {
      const change = changeByMember.get(memberId);
      if (!change) continue;
      this.map.reinforce(memberId, change.gained);
      for (const coin of change.lost) this.map.kill(memberId, coin);
    }
  }
}

function gameInfoOf({ game, season, startsAt }: KingdomGame): KingdomGameInfo {
  return { game, season, startsAtMs: Date.parse(startsAt) };
}

export function latestCheckpointDawnMs(game: KingdomGame, checkpoints: readonly KingdomCheckpoint[], beforeMs = Infinity): number | undefined {
  const dawns = checkpoints
    .filter((checkpoint) => checkpoint.game === game.game)
    .map((checkpoint) => Date.parse(checkpoint.dawn))
    .filter((dawnMs) => dawnMs <= beforeMs);
  return dawns.length > 0 ? Math.max(...dawns) : undefined;
}

function startingMapOf({ game, checkpoints }: KingdomInputs, checkpointDawnMs: number | undefined): KingdomMap {
  const gameInfo = gameInfoOf(game);
  if (checkpointDawnMs === undefined) return new KingdomMap(kingdomBoard, gameInfo);
  const rows = checkpoints.filter((checkpoint) => checkpoint.game === game.game && Date.parse(checkpoint.dawn) === checkpointDawnMs);
  return mapFromCheckpointRows(kingdomBoard, gameInfo, rows);
}

function ordersToPlay(orders: readonly KingdomOrder[], map: KingdomMap, clockMs: number, nowMs: number) {
  return orders
    .filter((order) => order.game === map.gameInfo.game && !map.hasApplied(order.id) && Date.parse(order.at) <= nowMs)
    .map((order) => ({ order, timeMs: Math.max(Date.parse(order.at), clockMs) }))
    .sort((a, b) => a.timeMs - b.timeMs || (a.order.id < b.order.id ? -1 : 1));
}

function playFrom(inputs: KingdomInputs, checkpointDawnMs: number | undefined, nowMs: number): KingdomMap {
  const map = startingMapOf(inputs, checkpointDawnMs);
  map.keepAppliedOrdersAmong(new Set(inputs.orders.map((order) => order.id)));
  let clockMs = checkpointDawnMs ?? map.gameInfo.startsAtMs;
  const replay = new KingdomReplay(map, inputs.ledger, clockMs);
  for (const { order, timeMs } of ordersToPlay(inputs.orders, map, clockMs, nowMs)) {
    replay.advance(clockMs, timeMs);
    clockMs = timeMs;
    applyOrder(map, order);
  }
  replay.advance(clockMs, nowMs);
  return replay.finished();
}

export function playKingdom(inputs: KingdomInputs, now: Date): KingdomMap {
  const nowMs = now.getTime();
  return playFrom(inputs, latestCheckpointDawnMs(inputs.game, inputs.checkpoints, nowMs), nowMs);
}

export function playKingdomAsOf(inputs: KingdomInputs, time: Date): KingdomMap | undefined {
  const timeMs = time.getTime();
  const checkpointDawnMs = latestCheckpointDawnMs(inputs.game, inputs.checkpoints, timeMs);
  if (checkpointDawnMs !== latestCheckpointDawnMs(inputs.game, inputs.checkpoints)) return undefined;
  return playFrom(inputs, checkpointDawnMs, timeMs);
}

export function msUntilNextTick(now: Date): number {
  return tickMs - (now.getTime() % tickMs);
}
