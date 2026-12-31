import type { Campaign, KingdomCheckpoint, KingdomGame, KingdomOrder, LedgerEntry, Trophy } from "../data/data";
import {
  checkpointMapOf,
  checkpointRowsOf,
  currentGameOf,
  kingdomBoard,
  latestCheckpointDawnMs,
  migratedKingdomMap,
  playKingdom,
  startOfDayMs,
  trophyBoardOf,
  type KingdomInputs,
} from "../derived/derived";
import { dayMs, seasonAfter, seasons } from "../rules/rules";
import type { WriterOf } from "./writers";

export interface KingdomUpkeepTables {
  kingdomGames: Pick<WriterOf<"kingdomGames">, "insert">;
  kingdomCheckpoints: Pick<WriterOf<"kingdomCheckpoints">, "insert" | "remove">;
  kingdomOrders: Pick<WriterOf<"kingdomOrders">, "remove">;
  trophies: Pick<WriterOf<"trophies">, "insert">;
}

export interface KingdomUpkeepRows {
  games: readonly KingdomGame[];
  checkpoints: readonly KingdomCheckpoint[];
  orders: readonly KingdomOrder[];
  ledger: readonly LedgerEntry[];
  trophies: readonly Trophy[];
  campaigns: readonly Campaign[];
}

function startFirstGame(tables: KingdomUpkeepTables, now: Date): void {
  tables.kingdomGames.insert({ game: 1, season: seasons[0], startsAt: now.toISOString() });
}

function awaitsCampaignMigration(game: KingdomGame, rows: KingdomUpkeepRows): boolean {
  return game.game === 1 && rows.campaigns.length > 0 && !rows.checkpoints.some((checkpoint) => checkpoint.game === 1);
}

function writeMigratedCheckpoint(tables: KingdomUpkeepTables, game: KingdomGame, rows: KingdomUpkeepRows, now: Date): void {
  const dawnMs = startOfDayMs(now.getTime());
  const dawn = new Date(dawnMs).toISOString();
  const gameInfo = { game: game.game, season: game.season, startsAtMs: Date.parse(game.startsAt) };
  const map = migratedKingdomMap(kingdomBoard, gameInfo, rows.campaigns, rows.ledger, dawnMs);
  for (const row of checkpointRowsOf(map)) tables.kingdomCheckpoints.insert({ game: game.game, dawn, ...row });
}

function inputsOf(game: KingdomGame, rows: KingdomUpkeepRows): KingdomInputs {
  return { game, checkpoints: rows.checkpoints, orders: rows.orders, ledger: rows.ledger };
}

function writeCheckpointIfDawnPassed(tables: KingdomUpkeepTables, game: KingdomGame, rows: KingdomUpkeepRows, now: Date): void {
  const lastDawnMs = startOfDayMs(now.getTime());
  const previousDawnMs = latestCheckpointDawnMs(game, rows.checkpoints);
  if (lastDawnMs <= (previousDawnMs ?? Date.parse(game.startsAt))) return;
  const inputs = inputsOf(game, rows);
  const map = playKingdom(inputs, new Date(lastDawnMs));
  const oldestReplayableMap = previousDawnMs === undefined ? map : checkpointMapOf(inputs, previousDawnMs);
  const dawn = new Date(lastDawnMs).toISOString();
  const staleCheckpointIds = rows.checkpoints
    .filter((checkpoint) => checkpoint.game !== game.game || Date.parse(checkpoint.dawn) !== previousDawnMs)
    .map((checkpoint) => checkpoint.id);
  const spentOrderIds = rows.orders.filter((order) => oldestReplayableMap.hasApplied(order.id) || order.game !== game.game).map((order) => order.id);
  for (const row of checkpointRowsOf(map)) tables.kingdomCheckpoints.insert({ game: game.game, dawn, ...row });
  for (const checkpointId of staleCheckpointIds) tables.kingdomCheckpoints.remove(checkpointId);
  for (const orderId of spentOrderIds) tables.kingdomOrders.remove(orderId);
}

function crownWinnerIfAny(tables: KingdomUpkeepTables, game: KingdomGame, rows: KingdomUpkeepRows, now: Date): void {
  if (rows.trophies.some((trophy) => trophy.game === game.game)) return;
  const map = playKingdom(inputsOf(game, rows), now);
  if (!map.winner) return;
  const { game: number, season } = game;
  tables.trophies.insert({ game: number, season, winnerId: map.winner.memberId, ...trophyBoardOf(map), at: new Date(map.winner.atMs).toISOString() });
  const nextDawn = new Date(startOfDayMs(now.getTime()) + dayMs).toISOString();
  tables.kingdomGames.insert({ game: number + 1, season: seasonAfter(season), startsAt: nextDawn });
}

export function keepKingdom(tables: KingdomUpkeepTables, rows: KingdomUpkeepRows, now = new Date()): void {
  const game = currentGameOf(rows.games);
  if (!game) return startFirstGame(tables, now);
  if (awaitsCampaignMigration(game, rows)) return writeMigratedCheckpoint(tables, game, rows, now);
  if (now.getTime() < Date.parse(game.startsAt)) return;
  writeCheckpointIfDawnPassed(tables, game, rows, now);
  crownWinnerIfAny(tables, game, rows, now);
}
