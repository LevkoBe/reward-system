import { kingdomBoardSide, type TerrainKind } from "../../rules/rules";
import { hashedUnit } from "./hashedUnit";
import { valueOrInserted } from "./valueOrInserted";

export interface BoardPoint {
  x: number;
  y: number;
}

const neighbourOffsets: readonly BoardPoint[] = [
  { x: 0, y: -1 },
  { x: 1, y: 0 },
  { x: 0, y: 1 },
  { x: -1, y: 0 },
];

const terrainLatticeStep = 6;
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
  const cellX = Math.floor(x / terrainLatticeStep);
  const cellY = Math.floor(y / terrainLatticeStep);
  const fractionX = smoothstep((x % terrainLatticeStep) / terrainLatticeStep);
  const fractionY = smoothstep((y % terrainLatticeStep) / terrainLatticeStep);
  const top = mix(hashedUnit([cellX, cellY]), hashedUnit([cellX + 1, cellY]), fractionX);
  const bottom = mix(hashedUnit([cellX, cellY + 1]), hashedUnit([cellX + 1, cellY + 1]), fractionX);
  return mix(top, bottom, fractionY);
}

function generatedTerrainAt({ x, y }: BoardPoint): TerrainKind {
  const height = 0.8 * valueNoise(x, y) + 0.2 * hashedUnit([x + 1000, y + 1000]);
  return terrainBands.find((band) => height < band.below)!.terrain;
}

export class Board {
  readonly squareCount: number;
  readonly squares: readonly number[];
  private readonly neighboursBySquare: readonly (readonly number[])[];
  private readonly terrainBySquare: readonly TerrainKind[];
  private readonly spiralOrderByOrigin = new Map<number, readonly number[]>();

  constructor(readonly side: number) {
    this.squareCount = side * side;
    this.squares = Array.from({ length: this.squareCount }, (_, square) => square);
    this.neighboursBySquare = this.squares.map((square) => this.neighboursOnBoardOf(square));
    this.terrainBySquare = this.squares.map((square) => generatedTerrainAt(this.pointOf(square)));
  }

  squareAt({ x, y }: BoardPoint): number {
    return y * this.side + x;
  }

  pointOf(square: number): BoardPoint {
    return { x: square % this.side, y: Math.floor(square / this.side) };
  }

  isOnBoard(square: number): boolean {
    return Number.isInteger(square) && square >= 0 && square < this.squareCount;
  }

  neighboursOf(square: number): readonly number[] {
    return this.neighboursBySquare[square];
  }

  terrainOf(square: number): TerrainKind {
    return this.terrainBySquare[square];
  }

  manhattanDistance(from: number, to: number): number {
    const a = this.pointOf(from);
    const b = this.pointOf(to);
    return Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
  }

  squaresWithin(origin: number, distance: number): number[] {
    const { x, y } = this.pointOf(origin);
    const offsets = Array.from({ length: 2 * distance + 1 }, (_, index) => index - distance);
    return offsets
      .flatMap((dy) => offsets.filter((dx) => Math.abs(dx) + Math.abs(dy) <= distance).map((dx) => ({ x: x + dx, y: y + dy })))
      .filter((point) => this.containsPoint(point))
      .map((point) => this.squareAt(point));
  }

  squaresByDistanceFrom(origin: number): readonly number[] {
    return valueOrInserted(this.spiralOrderByOrigin, origin, () => this.spiralOrderFrom(origin));
  }

  private containsPoint({ x, y }: BoardPoint): boolean {
    return x >= 0 && y >= 0 && x < this.side && y < this.side;
  }

  private neighboursOnBoardOf(square: number): number[] {
    const { x, y } = this.pointOf(square);
    return neighbourOffsets
      .map((offset) => ({ x: x + offset.x, y: y + offset.y }))
      .filter((point) => this.containsPoint(point))
      .map((point) => this.squareAt(point));
  }

  private spiralOrderFrom(origin: number): number[] {
    const originPoint = this.pointOf(origin);
    const rankBySquare = this.squares.map((square) => {
      const { x, y } = this.pointOf(square);
      const dx = x - originPoint.x;
      const dy = y - originPoint.y;
      return [dx * dx + dy * dy, Math.atan2(dy, dx)];
    });
    return [...this.squares].sort(
      (a, b) => rankBySquare[a][0] - rankBySquare[b][0] || rankBySquare[a][1] - rankBySquare[b][1],
    );
  }
}

export const kingdomBoard = new Board(kingdomBoardSide);
