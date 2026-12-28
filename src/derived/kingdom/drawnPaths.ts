import type { Board } from "./Board";

export interface DrawnPath {
  marksFromEnd: readonly number[];
  walkSquares: ReadonlySet<number>;
}

const longestStepWithinPath = 2;

function linesOf(board: Board, drawnSquares: readonly number[]): number[][] {
  const lines: number[][] = [];
  for (const square of drawnSquares) {
    const line = lines[lines.length - 1];
    if (line && board.manhattanDistance(line[line.length - 1], square) <= longestStepWithinPath) line.push(square);
    else lines.push([square]);
  }
  return lines;
}

function routeUpTo(board: Board, routes: readonly (readonly number[])[], square: number): readonly number[] {
  const [closest] = routes
    .flatMap((route) => route.map((mark, index) => ({ route, index, distance: board.manhattanDistance(mark, square) })))
    .filter(({ distance }) => distance <= longestStepWithinPath)
    .sort((a, b) => a.distance - b.distance);
  return closest ? closest.route.slice(0, closest.index + 1) : [];
}

function squaresBetween(board: Board, from: number, to: number): number[] {
  if (board.manhattanDistance(from, to) !== 2) return [];
  return board.neighboursOf(from).filter((square) => board.manhattanDistance(square, to) === 1);
}

function drawnPathAlong(board: Board, route: readonly number[]): DrawnPath {
  const connectingSquares = route.slice(1).flatMap((square, index) => squaresBetween(board, route[index], square));
  return { marksFromEnd: [...new Set([...route].reverse())], walkSquares: new Set([...route, ...connectingSquares]) };
}

export function drawnPathsOf(board: Board, drawnSquares: readonly number[]): DrawnPath[] {
  const routes: (readonly number[])[] = [];
  for (const line of linesOf(board, drawnSquares)) routes.push([...routeUpTo(board, routes, line[0]), ...line]);
  return routes.map((route) => drawnPathAlong(board, route));
}
