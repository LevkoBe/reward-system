import { neighboursOf, squareCount } from "./squares";

export function distanceField(targets: readonly number[]): readonly number[] {
  const distances = new Array<number>(squareCount).fill(Infinity);
  const queue = [...targets];
  for (const target of targets) distances[target] = 0;
  for (let head = 0; head < queue.length; head++) {
    const square = queue[head];
    for (const neighbour of neighboursOf(square)) {
      if (distances[neighbour] !== Infinity) continue;
      distances[neighbour] = distances[square] + 1;
      queue.push(neighbour);
    }
  }
  return distances;
}
