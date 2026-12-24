import { coinKinds, type CoinKind } from "./coins";

export type TerrainKind = "meadow" | "grass" | "sand" | "forest";

export const forcedEventKinds = ["move", "dawn"] as const;
export type ForcedEventKind = (typeof forcedEventKinds)[number];
export const campaignKinds = ["settle", "plan", ...forcedEventKinds] as const;
export type CampaignKind = (typeof campaignKinds)[number];

export const mapColumns = 32;
export const mapRows = 32;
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
export const soldiersPerFusion = 3;
