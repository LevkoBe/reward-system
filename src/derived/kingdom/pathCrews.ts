import type { Board } from "./Board";
import type { DrawnPath } from "./drawnPaths";
import type { MarchGoal } from "./goals";
import { detourHoursOf } from "./pathDistances";
import { ascendingBy } from "./squareOrder";

interface PathJoin {
  square: number;
  crew: PathCrew;
}

export class PathCrew {
  readonly walkers: number[] = [];
  private readonly openSquares: ReadonlySet<number>;
  private readonly markCount: number;

  constructor(
    private readonly board: Board,
    { marksFromEnd, walkSquares }: DrawnPath,
    private readonly filledCount: number,
    readonly goal: MarchGoal,
  ) {
    const filledMarks = new Set(marksFromEnd.slice(0, filledCount));
    this.openSquares = new Set([...walkSquares].filter((square) => !filledMarks.has(square)));
    this.markCount = marksFromEnd.length;
  }

  get isFull(): boolean {
    return this.crowdSize >= this.markCount;
  }

  isOnOpenPart(square: number): boolean {
    return this.openSquares.has(square);
  }

  costFor(square: number): number {
    return detourHoursOf(this.board, this.goal.distances[square]) + this.crowdSize;
  }

  closestFirst(soldiers: readonly number[]): number[] {
    return [...soldiers].sort(ascendingBy((square) => this.goal.distances[square]));
  }

  private get crowdSize(): number {
    return this.filledCount + this.walkers.length;
  }
}

function cheapestJoin(joins: readonly PathJoin[]): PathJoin | undefined {
  const pricedJoins = joins.map((join) => ({ join, cost: join.crew.costFor(join.square) })).filter(({ cost }) => cost !== Infinity);
  return pricedJoins.sort((a, b) => a.cost - b.cost)[0]?.join;
}

export class PathCrews {
  constructor(
    private readonly crews: readonly PathCrew[],
    private readonly overfillsPaths: boolean,
  ) {}

  isOnOpenPath(square: number): boolean {
    return this.crews.some((crew) => crew.isOnOpenPart(square));
  }

  keepOnTheirPaths(soldiers: readonly number[]): void {
    const joinsBySoldier = soldiers
      .map((square) => this.crews.filter((crew) => crew.isOnOpenPart(square)).map((crew) => ({ square, crew })))
      .filter((joins) => joins.length > 0);
    const fewestPathsFirst = joinsBySoldier.sort((a, b) => a.length - b.length || a[0].square - b[0].square);
    for (const joins of fewestPathsFirst) cheapestJoin(joins)?.crew.walkers.push(joins[0].square);
  }

  sendToCheapestPaths(soldiers: readonly number[]): void {
    const freeSoldiers = new Set(soldiers);
    const queues = this.crews.map((crew) => ({ crew, closestFirst: crew.closestFirst(soldiers) }));
    for (;;) {
      const joins = queues.flatMap(({ crew, closestFirst }) => {
        const square = closestFirst.find((soldier) => freeSoldiers.has(soldier));
        return square === undefined ? [] : [{ square, crew }];
      });
      const next = this.nextJoin(joins);
      if (!next) return;
      next.crew.walkers.push(next.square);
      freeSoldiers.delete(next.square);
    }
  }

  marchGoalBySquare(): Map<number, MarchGoal> {
    return new Map(this.crews.flatMap(({ walkers, goal }) => walkers.map((square) => [square, goal] as const)));
  }

  private nextJoin(joins: readonly PathJoin[]): PathJoin | undefined {
    const joinWithRoom = cheapestJoin(joins.filter(({ crew }) => !crew.isFull));
    return joinWithRoom || !this.overfillsPaths ? joinWithRoom : cheapestJoin(joins);
  }
}
