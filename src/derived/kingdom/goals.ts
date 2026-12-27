import type { GoalKind } from "../../rules/rules";
import { groupedBy } from "../rowMath";
import type { KingdomMap, Plan } from "./KingdomMap";
import { valueOrInserted } from "./valueOrInserted";

export type PathDistancesOf = (plan: Plan, goal: number) => readonly number[];

interface Squad {
  plan: Plan;
  squares: number[];
}

export interface MarchGoal {
  square: number;
  staysBeside: boolean;
}

type GoalBySquare = Map<number, number>;
type MarchGoalBySquare = Map<number, MarchGoal>;
type CanTakeMark = (square: number, mark: number) => boolean;
type SquareOrder = (a: number, b: number) => number;

function ascendingBy(valueOf: (square: number) => number): SquareOrder {
  return (a, b) => valueOf(a) - valueOf(b) || a - b;
}

function marchGoals(goalBySquare: GoalBySquare, staysBeside: boolean): [number, MarchGoal][] {
  return [...goalBySquare].map(([square, goal]) => [square, { square: goal, staysBeside }]);
}

class SquadOrders {
  private readonly home: number;
  private readonly marks: readonly number[];
  private readonly markSet: ReadonlySet<number>;
  private readonly protectedPlaces: ReadonlySet<number>;
  private readonly pathDistancesByMark = new Map<number, readonly number[]>();

  constructor(
    private readonly map: KingdomMap,
    private readonly memberId: string,
    private readonly squad: Squad,
    private readonly pathDistancesOf: PathDistancesOf,
    private readonly placesAwaitingGuard: ReadonlySet<number>,
  ) {
    this.home = map.homeOf(memberId)!;
    this.marks = squad.plan.targets;
    this.markSet = new Set(this.marks);
    this.protectedPlaces = new Set(map.protectedPlacesOf(memberId, squad.plan.strategy));
  }

  guardGoals(): GoalBySquare {
    const unguardedPlaces = [...this.protectedPlaces].filter((place) => !this.isTaken(place));
    return this.closestPairGoals(this.soldiersOffGuard(), unguardedPlaces);
  }

  marchGoalBySquare(guardGoalBySquare: ReadonlyMap<number, number>): MarchGoalBySquare {
    const soldiers = this.soldiersOffGuard().filter((square) => !guardGoalBySquare.has(square));
    const goalBySquare = this.goalsByKind[this.squad.plan.strategy.goal](soldiers);
    const extras = this.squad.plan.strategy.headcount === "all" ? this.offMarks(soldiers).filter((square) => !goalBySquare.has(square)) : [];
    return new Map([...marchGoals(goalBySquare, false), ...marchGoals(this.closestMarkGoals(extras), true)]);
  }

  private readonly nearestHomeFirst: SquareOrder = ascendingBy((square) => this.homeDistanceOf(square));

  private readonly isOffMark = (square: number): boolean => !this.markSet.has(square);

  private readonly isOffMarkOrNearerHome: CanTakeMark = (square, mark) => this.isOffMark(square) || this.nearestHomeFirst(mark, square) < 0;

  private readonly isFurtherOut: CanTakeMark = (square, mark) =>
    square !== mark && this.homeDistanceOf(mark) === this.homeDistanceOf(square) + this.map.board.manhattanDistance(square, mark);

  private readonly goalsByKind: Record<GoalKind, (soldiers: readonly number[]) => GoalBySquare> = {
    nearestWarrior: (soldiers) => this.closestPairGoals(this.offMarks(soldiers), this.openMarks()),
    nearHome: (soldiers) => this.rankedGoals(soldiers, this.marksFromHomeOutward(), [this.leavesForBetter() ? this.isOffMarkOrNearerHome : this.isOffMark]),
    farFromHome: (soldiers) =>
      this.rankedGoals(soldiers, this.marksFromHomeOutward().reverse(), this.leavesForBetter() ? [this.isFurtherOut, this.isOffMark] : [this.isOffMark]),
    path: (soldiers) => this.pathGoals(soldiers),
  };

  private soldiersOffGuard(): number[] {
    return this.squad.squares.filter((square) => !this.protectedPlaces.has(square));
  }

  private closestPairGoals(soldiers: readonly number[], places: readonly number[]): GoalBySquare {
    const pairs = soldiers
      .flatMap((square) => places.map((place) => ({ square, place, distance: this.distanceBetween(square, place) })))
      .filter(({ distance }) => distance !== Infinity)
      .sort((a, b) => a.distance - b.distance || a.place - b.place || a.square - b.square);
    const goalBySquare: GoalBySquare = new Map();
    const takenPlaces = new Set<number>();
    for (const { square, place } of pairs) {
      if (goalBySquare.has(square) || takenPlaces.has(place)) continue;
      goalBySquare.set(square, place);
      takenPlaces.add(place);
    }
    return goalBySquare;
  }

  private rankedGoals(soldiers: readonly number[], bestMarksFirst: readonly number[], passes: readonly CanTakeMark[]): GoalBySquare {
    const freeSoldiers = new Set(soldiers);
    const remainingMarks = new Set(bestMarksFirst.filter((mark) => !this.isTaken(mark)));
    const goalBySquare: GoalBySquare = new Map();
    for (const canTakeMark of passes) {
      for (const mark of remainingMarks) {
        const [closest] = this.closestTo(mark, [...freeSoldiers].filter((square) => canTakeMark(square, mark)));
        if (closest === undefined) continue;
        goalBySquare.set(closest, mark);
        freeSoldiers.delete(closest);
        remainingMarks.delete(mark);
      }
    }
    return goalBySquare;
  }

  private pathGoals(soldiers: readonly number[]): GoalBySquare {
    const farthestFirst = this.marksFromHomeOutward().reverse();
    const goalIndex = farthestFirst.findIndex((mark) => !this.isTaken(mark));
    if (goalIndex < 0) return new Map();
    const goal = farthestFirst[goalIndex];
    const filledMarks = new Set(farthestFirst.slice(0, goalIndex));
    const walkers = this.closestTo(goal, soldiers.filter((square) => !filledMarks.has(square)));
    const isLimited = this.squad.plan.strategy.headcount === "markCount";
    return new Map(walkers.slice(0, isLimited ? this.marks.length - goalIndex : undefined).map((square) => [square, goal]));
  }

  private closestMarkGoals(squares: readonly number[]): GoalBySquare {
    const goalBySquare: GoalBySquare = new Map();
    const openMarks = this.openMarks();
    for (const square of squares) {
      const goal = this.closestReachable(openMarks, square) ?? this.closestReachable(this.marks, square);
      if (goal !== undefined) goalBySquare.set(square, goal);
    }
    return goalBySquare;
  }

  private closestReachable(marks: readonly number[], square: number): number | undefined {
    const closestFirst = [...marks].sort(ascendingBy((mark) => this.map.board.manhattanDistance(square, mark)));
    return closestFirst.find((mark) => this.distanceBetween(square, mark) !== Infinity);
  }

  private closestTo(mark: number, squares: readonly number[]): number[] {
    return squares
      .filter((square) => this.distanceBetween(square, mark) !== Infinity)
      .sort(ascendingBy((square) => this.distanceBetween(square, mark)));
  }

  private marksFromHomeOutward(): number[] {
    return [...this.marks].sort(this.nearestHomeFirst);
  }

  private openMarks(): number[] {
    return this.marks.filter((mark) => !this.isTaken(mark));
  }

  private offMarks(soldiers: readonly number[]): number[] {
    return soldiers.filter(this.isOffMark);
  }

  private leavesForBetter(): boolean {
    return this.squad.plan.strategy.onReached === "findBetter";
  }

  private isTaken(mark: number): boolean {
    return this.placesAwaitingGuard.has(mark) || this.map.isHeldBy(this.memberId, mark);
  }

  private distanceBetween(square: number, mark: number): number {
    return valueOrInserted(this.pathDistancesByMark, mark, () => this.pathDistancesOf(this.squad.plan, mark))[square];
  }

  private homeDistanceOf(square: number): number {
    return this.map.board.manhattanDistance(this.home, square);
  }
}

function squadsOf(map: KingdomMap, memberId: string): Squad[] {
  const squaresByTroop = groupedBy(map.squaresOf(memberId), (square) => map.commandingTroopOf(map.soldierOn(square)!));
  return [...squaresByTroop].map(([troop, squares]) => ({ plan: map.planByTroopOf(memberId).get(troop)!, squares }));
}

export function marchGoalBySquareOf(map: KingdomMap, memberId: string, pathDistancesOf: PathDistancesOf): MarchGoalBySquare {
  const placesAwaitingGuard = new Set<number>();
  const squadOrders = squadsOf(map, memberId).map((squad) => new SquadOrders(map, memberId, squad, pathDistancesOf, placesAwaitingGuard));
  const guardGoalBySquare: GoalBySquare = new Map();
  for (const orders of squadOrders) {
    for (const [square, place] of orders.guardGoals()) {
      guardGoalBySquare.set(square, place);
      placesAwaitingGuard.add(place);
    }
  }
  return new Map([...marchGoals(guardGoalBySquare, false), ...squadOrders.flatMap((orders) => [...orders.marchGoalBySquare(guardGoalBySquare)])]);
}
