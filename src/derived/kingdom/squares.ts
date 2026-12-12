import { mapColumns, mapRows } from "../../rules/rules";
import { valueOrInserted } from "./valueOrInserted";

export interface MapPoint {
  x: number;
  y: number;
}

export const squareCount = mapColumns * mapRows;
export const allSquares: readonly number[] = Array.from({ length: squareCount }, (_, square) => square);

export function squareAt({ x, y }: MapPoint): number {
  return y * mapColumns + x;
}

export function pointOf(square: number): MapPoint {
  return { x: square % mapColumns, y: Math.floor(square / mapColumns) };
}

export function manhattanDistance(from: number, to: number): number {
  const columnGap = Math.abs((from % mapColumns) - (to % mapColumns));
  const rowGap = Math.abs(Math.floor(from / mapColumns) - Math.floor(to / mapColumns));
  return columnGap + rowGap;
}

function isOnMap({ x, y }: MapPoint): boolean {
  return x >= 0 && y >= 0 && x < mapColumns && y < mapRows;
}

const neighbourOffsets: readonly MapPoint[] = [
  { x: 0, y: -1 },
  { x: 1, y: 0 },
  { x: 0, y: 1 },
  { x: -1, y: 0 },
];

function neighboursOnMapOf(square: number): number[] {
  const { x, y } = pointOf(square);
  return neighbourOffsets
    .map((offset) => ({ x: x + offset.x, y: y + offset.y }))
    .filter(isOnMap)
    .map(squareAt);
}

const neighboursBySquare: readonly (readonly number[])[] = allSquares.map(neighboursOnMapOf);

export function neighboursOf(square: number): readonly number[] {
  return neighboursBySquare[square];
}

function spiralRank(origin: MapPoint, square: number): [distance: number, angle: number] {
  const { x, y } = pointOf(square);
  const dx = x - origin.x;
  const dy = y - origin.y;
  return [dx * dx + dy * dy, Math.atan2(dy, dx)];
}

function spiralOrderFrom(origin: number): number[] {
  const originPoint = pointOf(origin);
  const rankBySquare = allSquares.map((square) => spiralRank(originPoint, square));
  return [...allSquares].sort(
    (a, b) => rankBySquare[a][0] - rankBySquare[b][0] || rankBySquare[a][1] - rankBySquare[b][1],
  );
}

const spiralOrderByOrigin = new Map<number, readonly number[]>();

export function squaresByDistanceFrom(origin: number): readonly number[] {
  return valueOrInserted(spiralOrderByOrigin, origin, () => spiralOrderFrom(origin));
}
