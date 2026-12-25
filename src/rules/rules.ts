import type { PeriodOptions } from "@levkobe/c7one-dev/progression";

export { coinKinds, coinRankOf, deedCoins, multipliedPrice, noCoins, copperValueOf, copperValueOfPrice, defaultExchangeFee, exchangeYield, highestCoinFirst, nearestCoinOf, priceOfCopper, priceOfShare } from "./coins";
export type { CoinKind, DeedCoin, Price } from "./coins";
export {
  terrainKinds,
  seasons,
  kingdomOrderKinds,
  buildingKinds,
  goalKinds,
  contactKinds,
  defaultStrategy,
  tickMs,
  dayMs,
  defaultWarriorSymbolByCoin,
  warriorSymbolFieldOf,
  warriorSymbolFields,
  defendingMultiplier,
  structureStrength,
  soldiersPerFusion,
  winningTerritoryShare,
  kingdomBoardSide,
  campaignKinds,
  roadSpeedOf,
  seasonAfter,
} from "./kingdom";
export type {
  TerrainKind,
  Season,
  KingdomOrderKind,
  CampaignKind,
  BuildingKind,
  GoalKind,
  ContactKind,
  Strategy,
} from "./kingdom";

export const roles = ["admin", "player", "npc"] as const;
export type Role = (typeof roles)[number];

export const deedKinds = ["one-time", "planned", "repeatable"] as const;
export type DeedKind = (typeof deedKinds)[number];

export const claimCauses = ["step", "skip", "roll", "miss"] as const;
export type ClaimCause = (typeof claimCauses)[number];

export const stages = ["private", "published", "sponsored", "public"] as const;
export type Stage = (typeof stages)[number];

export const deedOrigins = ["written", "store"] as const;
export type DeedOrigin = (typeof deedOrigins)[number];

export const deedPayers = ["nobody", "bank", "sponsor"] as const;
export type DeedPayer = (typeof deedPayers)[number];

export const requestedPayers = ["bank", "owner", "nobody"] as const;
export type RequestedPayer = (typeof requestedPayers)[number];

export const stageByRequestedPayer: Record<RequestedPayer, Stage> = {
  bank: "published",
  owner: "sponsored",
  nobody: "private",
};

export const newDeedDefaults = { requestedPayer: "bank" } as const;

export const ownedItemTables = ["deeds", "rewards", "achievements"] as const;
export type OwnedItemTable = (typeof ownedItemTables)[number];

export const isAdoptableByBankByTable: Record<OwnedItemTable, boolean> = {
  deeds: false,
  rewards: false,
  achievements: true,
};

export const sponsorVerdicts = ["approved", "rejected"] as const;
export type SponsorVerdict = (typeof sponsorVerdicts)[number];

export const publicationVerdicts = ["approved", "rejected"] as const;

export const periods = ["day", "week", "month", "year"] as const;
export type Period = (typeof periods)[number];

export const duePeriods = ["day", "tomorrow", "week", "month", "year"] as const;
export type DuePeriod = (typeof duePeriods)[number];

export const repeatingKinds = [...periods, "custom"] as const;
export type RepeatingKind = (typeof repeatingKinds)[number];

export const repeats = ["never", ...repeatingKinds] as const;
export type Repeat = (typeof repeats)[number];

export const levelScales = ["fibonacci", "doubling", "linear"] as const;
export type LevelScale = (typeof levelScales)[number];

export const sides = ["earn", "spend"] as const;
export type Side = (typeof sides)[number];

export const newCategoryIcon = "folder";

export function isSharedOrOwnedBy(categoryOwnerId: unknown, ownerId: unknown): boolean {
  return categoryOwnerId === undefined || categoryOwnerId === ownerId;
}

export const offerKinds = ["gift", "trade", "bet", "loan"] as const;
export type OfferKind = (typeof offerKinds)[number];
export const offerAnswers = ["accepted", "declined"] as const;
export type OfferAnswer = (typeof offerAnswers)[number];
export const entryTypes = [
  "earn",
  "spend",
  "bonus",
  "transfer",
  "adjustment",
  "exchange",
  "game",
] as const;
export const logTypes = [...entryTypes, "edit"] as const;
export type LogType = (typeof logTypes)[number];
export const verdicts = ["questioned", "rejected", "approved"] as const;

export type AchievementRule =
  | {
      type: "count";
      scope: "all" | "eachDeed" | "eachCategory";
      levels: number[];
    }
  | { type: "countIn"; categoryId: string; levels: number[] }
  | { type: "trials"; categoryId: string; levels: number[] }
  | { type: "betsWon"; levels: number[] }
  | { type: "distinct"; of: "deeds" | "categories"; levels: number[] }
  | { type: "streak"; levels: number[] }
  | { type: "parallelStreaks"; days: number; levels: number[] }
  | { type: "achievements"; levels: number[] }
  | { type: "manual"; levels: number[] };

export const periodOptions: PeriodOptions = { weekStartsOn: 1 };

export const reportPeriods = ["all", "month", "week"] as const;
export type ReportPeriod = (typeof reportPeriods)[number];

export const earnModes = ["all", "day", "week", "month"] as const;
export type EarnMode = (typeof earnModes)[number];

export const deedSorts = ["manual", "name", "price", "newest", "recentlyDone", "tag"] as const;
export type DeedSort = (typeof deedSorts)[number];

export const colorBys = ["category", "tag", "price"] as const;
export type ColorBy = (typeof colorBys)[number];

export function missedDaysAllowed(streakLength: number): number {
  return String(streakLength).length;
}

export const streakmapDayCount = 30;

export const streakBonusRate = 5;

export const defaultBonusRate = 10;

export const streakBonusThresholds = [
  3, 5, 8, 13, 21, 34, 55, 89, 144, 233, 377,
];
