import { describe, expect, it } from "vitest";
import type { BoardPoint } from "../Board";
import { drawnPathsOf } from "../drawnPaths";
import { at, kingdomBoard, lineOf } from "./kingdomFixtures";

function drawnRoutesOf(points: readonly BoardPoint[]): BoardPoint[][] {
  return drawnPathsOf(kingdomBoard, points.map(at)).map(({ marksFromEnd }) => [...marksFromEnd].reverse().map((mark) => kingdomBoard.pointOf(mark)));
}

describe("drawn paths", () => {
  const eastward = lineOf({ x: 2, y: 5 }, { x: 8, y: 5 });

  it("keeps one line as one path that ends where the drawing ended", () => {
    expect(drawnRoutesOf(eastward)).toEqual([eastward]);
    expect(drawnRoutesOf([...eastward].reverse())).toEqual([[...eastward].reverse()]);
  });

  it("connects a diagonal line through the squares beside it", () => {
    const [path, ...others] = drawnPathsOf(kingdomBoard, [{ x: 2, y: 2 }, { x: 3, y: 3 }].map(at));
    expect(others).toEqual([]);
    expect(path.marksFromEnd).toHaveLength(2);
    expect(path.walkSquares).toEqual(new Set([{ x: 2, y: 2 }, { x: 3, y: 3 }, { x: 3, y: 2 }, { x: 2, y: 3 }].map(at)));
  });

  it("splits lines that start apart, and continues a line that starts beside the last mark", () => {
    const farLine = lineOf({ x: 2, y: 12 }, { x: 8, y: 12 });
    const continuation = lineOf({ x: 8, y: 6 }, { x: 8, y: 9 });
    expect(drawnRoutesOf([...eastward, ...farLine])).toEqual([eastward, farLine]);
    expect(drawnRoutesOf([...eastward, ...continuation])).toEqual([[...eastward, ...continuation]]);
  });

  it("keeps both lines whole when they cross or end on the same goal", () => {
    const crossing = lineOf({ x: 5, y: 1 }, { x: 5, y: 9 });
    const sameGoal = lineOf({ x: 8, y: 12 }, { x: 8, y: 5 });
    expect(drawnRoutesOf([...eastward, ...crossing])).toEqual([eastward, crossing]);
    expect(drawnRoutesOf([...eastward, ...sameGoal])).toEqual([eastward, sameGoal]);
  });

  it("starts a branch with the shared part of the earlier path", () => {
    const branch = lineOf({ x: 4, y: 6 }, { x: 4, y: 10 });
    expect(drawnRoutesOf([...eastward, ...branch])).toEqual([eastward, [...eastward.slice(0, 3), ...branch]]);
  });
});
