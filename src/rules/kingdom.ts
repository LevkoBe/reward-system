import { coinKinds, coinRankOf, type CoinKind } from "./coins";

export type TerrainKind = "meadow" | "grass" | "sand" | "forest";
export const terrainKinds: readonly TerrainKind[] = ["meadow", "grass", "sand", "forest"];

export const seasons = ["spring", "summer", "autumn", "winter"] as const;
export type Season = (typeof seasons)[number];

export const kingdomOrderKinds = ["settle", "plan", "build"] as const;
export type KingdomOrderKind = (typeof kingdomOrderKinds)[number];

export const buildingKinds = ["road", "structure"] as const;
export type BuildingKind = (typeof buildingKinds)[number];

export const goalKinds = ["nearest", "spread", "together", "nearHome"] as const;
export type GoalKind = (typeof goalKinds)[number];

export const contactKinds = ["attack", "holdLine", "goAround"] as const;
export type ContactKind = (typeof contactKinds)[number];

export const garrisonSizes = [0, 1, 3] as const;
export type GarrisonSize = (typeof garrisonSizes)[number];

export interface Strategy {
  goal: GoalKind;
  contact: ContactKind;
  garrison: GarrisonSize;
}

export const defaultStrategy: Strategy = { goal: "nearest", contact: "attack", garrison: 0 };

export const tickMs = 3_600_000;
export const dayMs = 86_400_000;
export const defaultWarriorSymbolByCoin: Record<CoinKind, string> = {
  copper: "●",
  bronze: "▲",
  silver: "■",
  gold: "◆",
  unique: "★",
};

export function warriorSymbolFieldOf<Coin extends CoinKind>(coin: Coin): `${Coin}Symbol` {
  return `${coin}Symbol`;
}

export const warriorSymbolFields = coinKinds.map(warriorSymbolFieldOf);
export const defendingMultiplier = 2;
export const structureStrength = 4;
export const soldiersPerFusion = 3;
export const winningTerritoryShare = 0.75;

const smallestBoardSide = 16;
const largestBoardSide = 32;
const boardSidePerRootPlayer = 8;

export function boardSideFor(playerCount: number): number {
  const side = Math.round(boardSidePerRootPlayer * Math.sqrt(playerCount));
  return Math.min(largestBoardSide, Math.max(smallestBoardSide, side));
}

export function roadSpeedOf(coin: CoinKind): number {
  return 2 ** (coinRankOf(coin) + 1);
}

export function seasonAfter(season: Season): Season {
  return seasons[(seasons.indexOf(season) + 1) % seasons.length];
}
