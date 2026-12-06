import type { Acceptance, Claim, Deed, LedgerEntry, Offer, Order, Review, Reward } from "../../data/data";
import { EarnRecords, OfferRecords, SpendRecords } from "../../derived/derived";
import type { EarnTables, OfferTables, SpendTables } from "../commands";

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
    kind: "habit",
    bills: 3,
    archived: false,
    order: 0,
    ...overrides,
  } as Deed;
}

export function rewardRow(overrides: Partial<Reward> = {}): Reward {
  return {
    id: `reward-${nextId++}`,
    name: "Reward",
    categoryId: "category",
    cost: 10,
    oneOff: false,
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
  const offers: Offer[] = [];
  const acceptances: Acceptance[] = [];
  const tables = {
    claims: memoryTable(claims),
    orders: memoryTable(orders),
    ledger: memoryTable(ledger),
    reviews: memoryTable(reviews),
    offers: memoryTable(offers),
    acceptances: memoryTable(acceptances),
  } as unknown as EarnTables & SpendTables & OfferTables;
  const costOf = (rewardId: string) => rewards.find((reward) => reward.id === rewardId)?.cost ?? 0;
  return {
    tables,
    claims,
    orders,
    ledger,
    offers,
    records: () => new EarnRecords(claims, ledger, reviews),
    offerRecords: () => new OfferRecords(offers, acceptances, ledger, reviews),
    spendRecords: () => new SpendRecords(orders, ledger, reviews, costOf),
  };
}
