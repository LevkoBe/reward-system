import { coinKinds, roadSpeedOf } from "../../rules/rules";
import type { Board } from "./Board";

const fastestRoadSpeed = Math.max(...coinKinds.map(roadSpeedOf));

export function detourSlowdownOn(board: Board): number {
  return board.squareCount * fastestRoadSpeed;
}

export function detourHoursOf(board: Board, distance: number): number {
  return Math.floor(distance / detourSlowdownOn(board));
}

class SquareQueueByDistance {
  private readonly heap: { square: number; distance: number }[] = [];

  get isEmpty(): boolean {
    return this.heap.length === 0;
  }

  push(square: number, distance: number): void {
    this.heap.push({ square, distance });
    this.siftUp(this.heap.length - 1);
  }

  popNearest(): { square: number; distance: number } {
    const nearest = this.heap[0];
    const last = this.heap.pop()!;
    if (this.heap.length > 0) {
      this.heap[0] = last;
      this.siftDown(0);
    }
    return nearest;
  }

  private isCloser(a: number, b: number): boolean {
    const first = this.heap[a];
    const second = this.heap[b];
    return first.distance < second.distance || (first.distance === second.distance && first.square < second.square);
  }

  private swap(a: number, b: number): void {
    [this.heap[a], this.heap[b]] = [this.heap[b], this.heap[a]];
  }

  private siftUp(index: number): void {
    while (index > 0) {
      const parent = (index - 1) >> 1;
      if (!this.isCloser(index, parent)) return;
      this.swap(index, parent);
      index = parent;
    }
  }

  private siftDown(index: number): void {
    for (;;) {
      const left = 2 * index + 1;
      const right = left + 1;
      let closest = index;
      if (left < this.heap.length && this.isCloser(left, closest)) closest = left;
      if (right < this.heap.length && this.isCloser(right, closest)) closest = right;
      if (closest === index) return;
      this.swap(index, closest);
      index = closest;
    }
  }
}

export interface PathTerrain {
  speedOf: (square: number) => number;
  isWall: (square: number) => boolean;
}

export function pathDistancesTo(board: Board, goal: number, { speedOf, isWall }: PathTerrain): readonly number[] {
  const distances = new Array<number>(board.squareCount).fill(Infinity);
  const queue = new SquareQueueByDistance();
  distances[goal] = 0;
  queue.push(goal, 0);
  while (!queue.isEmpty) {
    const { square, distance } = queue.popNearest();
    if (distance > distances[square]) continue;
    for (const neighbour of board.neighboursOf(square)) {
      if (isWall(neighbour)) continue;
      const throughSquare = distance + 1 / speedOf(neighbour);
      if (throughSquare >= distances[neighbour]) continue;
      distances[neighbour] = throughSquare;
      queue.push(neighbour, throughSquare);
    }
  }
  return distances;
}
