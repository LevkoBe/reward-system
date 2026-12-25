import { coinKinds, coinRankOf, type CoinKind } from "./coins";

export type TerrainKind = "meadow" | "grass" | "sand" | "forest";
export const terrainKinds: readonly TerrainKind[] = ["meadow", "grass", "sand", "forest"];

export const seasons = ["spring", "summer", "autumn", "winter"] as const;
export type Season = (typeof seasons)[number];

export const kingdomOrderKinds = ["settle", "plan", "build"] as const;
export type KingdomOrderKind = (typeof kingdomOrderKinds)[number];

export const campaignKinds = ["settle", "plan", "move", "dawn"] as const;
export type CampaignKind = (typeof campaignKinds)[number];

export const buildingKinds = ["road", "structure"] as const;
export type BuildingKind = (typeof buildingKinds)[number];

export const goalKinds = ["nearest", "spread", "path", "nearHome", "farFromHome"] as const;
export type GoalKind = (typeof goalKinds)[number];

export const contactKinds = ["attack", "holdLine", "goAround"] as const;
export type ContactKind = (typeof contactKinds)[number];

export interface Strategy {
  goal: GoalKind;
  contact: ContactKind;
  garrison: number;
}

export const defaultStrategy: Strategy = { goal: "nearest", contact: "attack", garrison: 0 };

export function isSameStrategy(first: Strategy, second: Strategy): boolean {
  return first.goal === second.goal && first.contact === second.contact && first.garrison === second.garrison;
}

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
export const previewHourCount = 5;

export const kingdomBoardSide = 32;

export function roadSpeedOf(coin: CoinKind): number {
  return 2 ** (coinRankOf(coin) + 1);
}

export function seasonAfter(season: Season): Season {
  return seasons[(seasons.indexOf(season) + 1) % seasons.length];
}
