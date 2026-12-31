import { coinKinds, coinRankOf, type CoinKind } from "./coins";

export type TerrainKind = "meadow" | "grass" | "sand" | "forest";
export const terrainKinds: readonly TerrainKind[] = ["meadow", "grass", "sand", "forest"];

export const seasons = ["spring", "summer", "autumn", "winter"] as const;
export type Season = (typeof seasons)[number];

export const kingdomOrderKinds = ["settle", "plan", "hold", "follow", "build"] as const;
export type KingdomOrderKind = (typeof kingdomOrderKinds)[number];

export const campaignKinds = ["settle", "plan", "move", "dawn"] as const;
export type CampaignKind = (typeof campaignKinds)[number];

export const buildingKinds = ["road", "structure"] as const;
export type BuildingKind = (typeof buildingKinds)[number];

export const goalKinds = ["nearestWarrior", "nearHome", "farFromHome", "path"] as const;
export type GoalKind = (typeof goalKinds)[number];

export const contactKinds = ["attack", "holdLine", "standReady", "goAround"] as const;
export type ContactKind = (typeof contactKinds)[number];

export const headcountKinds = ["all", "markCount"] as const;
export type HeadcountKind = (typeof headcountKinds)[number];

export const reachedKinds = ["stop", "findBetter"] as const;
export type ReachedKind = (typeof reachedKinds)[number];

export const protectedPlaceKinds = ["home", "forts"] as const;
export type ProtectedPlaceKind = (typeof protectedPlaceKinds)[number];

export interface Strategy {
  headcount: HeadcountKind;
  goal: GoalKind;
  contact: ContactKind;
  onReached: ReachedKind;
}

export const dutyKinds = ["ownMarks", "sharedMarks", ...protectedPlaceKinds] as const;
export type DutyKind = (typeof dutyKinds)[number];

export interface Priorities {
  duties: readonly DutyKind[];
  protect: readonly ProtectedPlaceKind[];
  higherCoinFirst: boolean;
}

export const defaultPriorities: Priorities = { duties: dutyKinds, protect: [], higherCoinFirst: true };

export function isProtectedPlaceKind(duty: DutyKind): duty is ProtectedPlaceKind {
  return (protectedPlaceKinds as readonly DutyKind[]).includes(duty);
}

export function isSamePriorities(first: Priorities, second: Priorities): boolean {
  const settings = Object.keys(defaultPriorities) as (keyof Priorities)[];
  return settings.every((setting) => String(first[setting]) === String(second[setting]));
}

export const defaultStrategy: Strategy = {
  headcount: "all",
  goal: "nearestWarrior",
  contact: "attack",
  onReached: "stop",
};

export function protectedPlacesAmong(values: readonly unknown[]): ProtectedPlaceKind[] {
  return protectedPlaceKinds.filter((kind) => values.includes(kind));
}

export function isSameStrategy(first: Strategy, second: Strategy): boolean {
  const settings = Object.keys(defaultStrategy) as (keyof Strategy)[];
  return settings.every((setting) => String(first[setting]) === String(second[setting]));
}

export function ranksReachableMarks(goal: GoalKind): boolean {
  return goal === "nearHome" || goal === "farFromHome";
}

export const troopKinds = ["all", ...coinKinds] as const;
export type Troop = (typeof troopKinds)[number];
export const highestTroopFirst = [...troopKinds].reverse();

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
export const standReadyDistance = 3;
export const soldiersPerFusion = 3;
export const winningTerritoryShare = 0.75;
export const previewHourCount = 5;
export const replayHourCount = 24;

export const kingdomBoardSide = 32;

export function roadSpeedOf(coin: CoinKind): number {
  return 2 ** (coinRankOf(coin) + 1);
}

export function seasonAfter(season: Season): Season {
  return seasons[(seasons.indexOf(season) + 1) % seasons.length];
}
