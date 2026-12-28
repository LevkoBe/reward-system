export type SquareOrder = (a: number, b: number) => number;

export function ascendingBy(valueOf: (square: number) => number): SquareOrder {
  return (a, b) => valueOf(a) - valueOf(b) || a - b;
}
