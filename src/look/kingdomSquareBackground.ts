import type { TerrainKind } from "../rules/rules";

const territoryTintPercent = 45;

export function kingdomSquareBackground(terrain: TerrainKind, territoryColor?: string): string {
  const terrainColor = `var(--color-terrain-${terrain})`;
  if (!territoryColor) return terrainColor;
  return `color-mix(in oklab, ${territoryColor} ${territoryTintPercent}%, ${terrainColor})`;
}
