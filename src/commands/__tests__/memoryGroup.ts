import type {
  Claim,
  Deed,
  Exchange,
  Gift,
  GiftAnswerRow,
  KingdomCheckpoint,
  KingdomGame,
  KingdomOrder,
  LedgerEntry,
  Order,
  Publication,
  Review,
  Reward,
  Roll,
  StepTick,
  Submission,
  Trophy,
} from "../../data/data";
import {
  EarnRecords,
  ExchangeRecords,
  GiftRecords,
  rewardPriceOf,
  SpendRecords,
} from "../../derived/derived";
import { reviewSubmission, submit, type EarnTables, type ReviewDetails, type KingdomTables, type KingdomUpkeepTables, type GiftTables, type SpendTables, type Verdict, type WalletTables } from "../commands";
import type { WriterOf } from "../writers";

export const noDayWork = { missedDeeds: [], partialShares: [] };

let nextId = 0;
let clock = Date.parse("2026-01-01T00:00:00Z");

export function nextTime(): string {
  clock += 1000;
  return new Date(clock).toISOString();
}

export function memoryTable<Row extends { id: string }>(rows: Row[]) {
  return {
    insert: (newRow: Omit<Row, "id">) => {
      const row = { ...newRow, id: `id-${nextId++}` } as Row;
      rows.push(row);
      return row;
    },
    insertRows: (newRows: readonly Row[]) => {
      rows.push(...newRows);
    },
    update: (id: string, patch: Partial<Row>) => {
      const index = rows.findIndex((row) => row.id === id);
      rows[index] = { ...rows[index], ...patch };
    },
    remove: (id: string) => {
      rows.splice(rows.findIndex((row) => row.id === id), 1);
    },
  };
}

export function deedRow(overrides: Partial<Deed> = {}): Deed {
  return {
    id: `deed-${nextId++}`,
    name: "Deed",
    categoryId: "category",
    repeat: "day",
    coin: "silver",
    stage: "private",
    revision: 0,
    origin: "store",
    payer: "bank",
    requestedPayer: "bank",
    archived: false,
    order: 0,
    ...overrides,
  } as Deed;
}

export function storeDeedRow(overrides: Partial<Deed> = {}): Deed {
  return deedRow({ stage: "public", origin: "written", payer: "bank", ...overrides });
}

export function rewardRow(overrides: Partial<Reward> = {}): Reward {
  return {
    id: `reward-${nextId++}`,
    name: "Reward",
    categoryId: "category",
    cost: 10,
    coin: "bronze",
    stage: "public",
    revision: 0,
    archived: false,
    order: 0,
    ...overrides,
  } as Reward;
}

export function memoryGroup(rewards: readonly Reward[] = []) {
  const claims: Claim[] = [];
  const orders: Order[] = [];
  const ledger: LedgerEntry[] = [];
  const reviews: Review[] = [];
  const gifts: Gift[] = [];
  const giftAnswers: GiftAnswerRow[] = [];
  const publications: Publication[] = [];
  const rolls: Roll[] = [];
  const kingdomGames: KingdomGame[] = [];
  const kingdomOrders: KingdomOrder[] = [];
  const kingdomCheckpoints: KingdomCheckpoint[] = [];
  const trophies: Trophy[] = [];
  const exchanges: Exchange[] = [];
  const stepTicks: StepTick[] = [];
  const submissions: Submission[] = [];
  const tables = {
    claims: memoryTable(claims),
    orders: memoryTable(orders),
    ledger: memoryTable(ledger),
    reviews: memoryTable(reviews),
    gifts: memoryTable(gifts),
    giftAnswers: memoryTable(giftAnswers),
    publications: memoryTable(publications),
    rolls: memoryTable(rolls),
    kingdomGames: memoryTable(kingdomGames),
    kingdomOrders: memoryTable(kingdomOrders),
    kingdomCheckpoints: memoryTable(kingdomCheckpoints),
    trophies: memoryTable(trophies),
    exchanges: memoryTable(exchanges),
    stepTicks: memoryTable(stepTicks),
    submissions: memoryTable(submissions),
  } as unknown as EarnTables & SpendTables & GiftTables & { gifts: WriterOf<"gifts"> } & KingdomTables & KingdomUpkeepTables & WalletTables;
  const priceOf = (rewardId: string) => {
    const reward = rewards.find((candidate) => candidate.id === rewardId);
    return reward ? rewardPriceOf(reward) : { count: 0, coin: "bronze" as const };
  };
  const records = () => new EarnRecords(claims, ledger, reviews, rolls, new Map(), stepTicks, submissions);
  const reviewBatch = (memberId: string, deeds: readonly Deed[], verdict: Verdict, details: Omit<ReviewDetails, "note"> = {}) => {
    const at = details.at ?? nextTime();
    submit(tables, records(), memberId, noDayWork, at);
    reviewSubmission(tables, records(), submissions[submissions.length - 1], deeds, verdict, { ...details, at });
  };
  return {
    tables,
    rewards,
    claims,
    orders,
    ledger,
    reviews,
    publications,
    rolls,
    kingdomGames,
    kingdomOrders,
    kingdomCheckpoints,
    trophies,
    exchanges,
    stepTicks,
    submissions,
    records,
    reviewBatch,
    giftRecords: () => new GiftRecords(gifts, giftAnswers, ledger),
    spendRecords: () => new SpendRecords(orders, ledger, reviews, priceOf, new Map(), new ExchangeRecords(exchanges, ledger)),
  };
}
