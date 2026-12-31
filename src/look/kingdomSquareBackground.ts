import type { CoinKind, Season, TerrainKind } from "../rules/rules";
import { coinColor } from "./coinColor";

const territoryTintPercent = 45;
const roadWidth = "18%";
const roadWidthWithEdges = "28%";
const roadEdgeColor = "rgb(0 0 0 / 0.55)";
const structureTintPercent = 80;

export interface SquareLook {
  season: Season;
  terrain: TerrainKind;
  territoryColor?: string;
  roadCoin?: CoinKind;
  structureOwnerColor?: string;
}

function mixed(color: string, percent: number, base: string): string {
  return `color-mix(in oklab, ${color} ${percent}%, ${base})`;
}

function crossOf(color: string, lineWidth: string): string[] {
  const fill = `linear-gradient(${color}, ${color})`;
  return [`${fill} center / 100% ${lineWidth} no-repeat`, `${fill} center / ${lineWidth} 100% no-repeat`];
}

function groundColorOf({ season, terrain, territoryColor, structureOwnerColor }: SquareLook): string {
  const terrainColor = `var(--color-terrain-${season}-${terrain})`;
  if (structureOwnerColor) return mixed(structureOwnerColor, structureTintPercent, terrainColor);
  return territoryColor ? mixed(territoryColor, territoryTintPercent, terrainColor) : terrainColor;
}

export function kingdomSquareBackground(look: SquareLook): string {
  const groundColor = groundColorOf(look);
  if (!look.roadCoin) return groundColor;
  return [...crossOf(coinColor(look.roadCoin), roadWidth), ...crossOf(roadEdgeColor, roadWidthWithEdges), groundColor].join(", ");
}
