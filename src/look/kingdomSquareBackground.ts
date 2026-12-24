import type { CoinKind, Season, TerrainKind } from "../rules/rules";
import { coinColor } from "./coinColor";

const territoryTintPercent = 45;
const roadTintPercent = 60;
const structureTintPercent = 80;

export interface SquareLook {
  season: Season;
  terrain: TerrainKind;
  territoryColor?: string;
  roadCoin?: CoinKind;
  structureColor?: string;
}

function mixed(color: string, percent: number, base: string): string {
  return `color-mix(in oklab, ${color} ${percent}%, ${base})`;
}

export function kingdomSquareBackground({ season, terrain, territoryColor, roadCoin, structureColor }: SquareLook): string {
  const terrainColor = `var(--color-terrain-${season}-${terrain})`;
  const groundColor = roadCoin ? mixed(coinColor(roadCoin), roadTintPercent, terrainColor) : terrainColor;
  if (structureColor) return mixed(structureColor, structureTintPercent, groundColor);
  return territoryColor ? mixed(territoryColor, territoryTintPercent, groundColor) : groundColor;
}
