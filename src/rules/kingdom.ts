export type TerrainKind = "meadow" | "grass" | "sand" | "forest";

export const campaignKinds = ["settle", "plan"] as const;
export type CampaignKind = (typeof campaignKinds)[number];

export const mapColumns = 32;
export const mapRows = 32;
export const tickMs = 3_600_000;
export const dayMs = 86_400_000;
export const defaultWarriorSymbol = "X";
export const defendingMultiplier = 2;
export const soldiersPerFusion = 3;
