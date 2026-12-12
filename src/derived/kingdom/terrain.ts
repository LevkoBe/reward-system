import type { TerrainKind } from "../../rules/rules";
import { hashedUnit } from "./hashedUnit";
import { allSquares, pointOf } from "./squares";

const latticeStep = 6;
const terrainBands: readonly { below: number; terrain: TerrainKind }[] = [
  { below: 0.3, terrain: "sand" },
  { below: 0.52, terrain: "meadow" },
  { below: 0.74, terrain: "grass" },
  { below: Infinity, terrain: "forest" },
];

function smoothstep(fraction: number): number {
  return fraction * fraction * (3 - 2 * fraction);
}

function mix(from: number, to: number, fraction: number): number {
  return from + (to - from) * fraction;
}

function valueNoise(x: number, y: number): number {
  const cellX = Math.floor(x / latticeStep);
  const cellY = Math.floor(y / latticeStep);
  const fractionX = smoothstep((x % latticeStep) / latticeStep);
  const fractionY = smoothstep((y % latticeStep) / latticeStep);
  const top = mix(hashedUnit([cellX, cellY]), hashedUnit([cellX + 1, cellY]), fractionX);
  const bottom = mix(hashedUnit([cellX, cellY + 1]), hashedUnit([cellX + 1, cellY + 1]), fractionX);
  return mix(top, bottom, fractionY);
}

function generatedTerrainOf(square: number): TerrainKind {
  const { x, y } = pointOf(square);
  const height = 0.8 * valueNoise(x, y) + 0.2 * hashedUnit([x + 1000, y + 1000]);
  return terrainBands.find((band) => height < band.below)!.terrain;
}

const terrainBySquare: readonly TerrainKind[] = allSquares.map(generatedTerrainOf);

export function terrainOf(square: number): TerrainKind {
  return terrainBySquare[square];
}
