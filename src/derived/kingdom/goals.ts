import { coinRankOf, type CoinKind, type GoalKind } from "../../rules/rules";
import { groupedBy } from "../rowMath";
import type { KingdomMap, Plan } from "./KingdomMap";
import { valueOrInserted } from "./valueOrInserted";

export type PathDistancesOf = (plan: Plan, goal: number) => readonly number[];

interface Squad {
  coin: CoinKind;
  plan: Plan;
  squares: number[];
}

export interface MarchGoal {
  square: number;
  staysBeside: boolean;
}

type GoalBySquare = Map<number, number>;
type MarchGoalBySquare = Map<number, MarchGoal>;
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
  private readonly pathDistancesByMark = new Map<number, readonly number[]>();

  constructor(
    private readonly map: KingdomMap,
    private readonly memberId: string,
    private readonly squad: Squad,
    private readonly pathDistancesOf: PathDistancesOf,
  ) {
    this.home = map.homeOf(memberId)!;
    this.marks = squad.plan.targets;
    this.markSet = new Set(this.marks);
  }

  marchGoalBySquare(): MarchGoalBySquare {
    const garrison = this.garrison();
    const soldiers = this.squad.squares.filter((square) => !garrison.includes(square));
    const goalBySquare = this.goalsByKind[this.squad.plan.strategy.goal](soldiers);
    for (const square of garrison) goalBySquare.set(square, this.home);
    const extras = this.squad.plan.strategy.headcount === "all" ? this.offMarks(soldiers).filter((square) => !goalBySquare.has(square)) : [];
    return new Map([...marchGoals(goalBySquare, false), ...marchGoals(this.closestMarkGoals(extras), true)]);
  }

  private readonly goalsByKind: Record<GoalKind, (soldiers: readonly number[]) => GoalBySquare> = {
    nearestWarrior: (soldiers) => this.closestPairGoals(soldiers),
    nearHome: (soldiers) => this.rankedGoals(soldiers, this.marksFromHomeOutward()),
    farFromHome: (soldiers) => this.rankedGoals(soldiers, this.marksFromHomeOutward().reverse()),
    path: (soldiers) => this.pathGoals(soldiers),
  };

  private garrison(): number[] {
    const strongestNearHomeFirst: SquareOrder = (a, b) => this.rankOn(b) - this.rankOn(a) || ascendingBy((square) => this.homeDistanceOf(square))(a, b);
    return [...this.squad.squares].sort(strongestNearHomeFirst).slice(0, this.squad.plan.strategy.garrison);
  }

  private closestPairGoals(soldiers: readonly number[]): GoalBySquare {
    const pairs = this.offMarks(soldiers)
      .flatMap((square) => this.openMarks().map((mark) => ({ square, mark, distance: this.distanceBetween(square, mark) })))
      .filter(({ distance }) => distance !== Infinity)
      .sort((a, b) => this.followerRankOn(a.square) - this.followerRankOn(b.square) || a.distance - b.distance || a.mark - b.mark || a.square - b.square);
    const goalBySquare: GoalBySquare = new Map();
    const takenMarks = new Set<number>();
    for (const { square, mark } of pairs) {
      if (goalBySquare.has(square) || takenMarks.has(mark)) continue;
      goalBySquare.set(square, mark);
      takenMarks.add(mark);
    }
    return goalBySquare;
  }

  private rankedGoals(soldiers: readonly number[], bestMarksFirst: readonly number[]): GoalBySquare {
    const leavesForBetter = this.squad.plan.strategy.onReached === "findBetter";
    const priorityByMark = new Map(bestMarksFirst.map((mark, priority) => [mark, priority]));
    const freeSoldiers = new Set(leavesForBetter ? soldiers : this.offMarks(soldiers));
    const goalBySquare: GoalBySquare = new Map();
    for (const mark of bestMarksFirst.filter((candidate) => !this.isHeld(candidate))) {
      const priority = priorityByMark.get(mark)!;
      const candidates = [...freeSoldiers].filter((square) => (priorityByMark.get(square) ?? Infinity) > priority);
      const [closest] = this.closestTo(mark, candidates);
      if (closest === undefined) continue;
      goalBySquare.set(closest, mark);
      freeSoldiers.delete(closest);
    }
    return goalBySquare;
  }

  private pathGoals(soldiers: readonly number[]): GoalBySquare {
    const farthestFirst = this.marksFromHomeOutward().reverse();
    const goalIndex = farthestFirst.findIndex((mark) => !this.isHeld(mark));
    if (goalIndex < 0) return new Map();
    const goal = farthestFirst[goalIndex];
    const filledMarks = new Set(farthestFirst.slice(0, goalIndex));
    const walkers = this.closestTo(goal, soldiers.filter((square) => !filledMarks.has(square)));
    const isLimited = this.squad.plan.strategy.headcount === "markCount";
    return new Map(walkers.slice(0, isLimited ? this.marks.length - goalIndex : undefined).map((square) => [square, goal]));
  }

  private closestMarkGoals(squares: readonly number[]): GoalBySquare {
    const goalBySquare: GoalBySquare = new Map();
    for (const square of squares) {
      const closestMarksFirst = [...this.marks].sort(ascendingBy((mark) => this.map.board.manhattanDistance(square, mark)));
      const goal = closestMarksFirst.find((mark) => this.distanceBetween(square, mark) !== Infinity);
      if (goal !== undefined) goalBySquare.set(square, goal);
    }
    return goalBySquare;
  }

  private closestTo(mark: number, squares: readonly number[]): number[] {
    return squares
      .filter((square) => this.distanceBetween(square, mark) !== Infinity)
      .sort((a, b) => this.followerRankOn(a) - this.followerRankOn(b) || ascendingBy((square) => this.distanceBetween(square, mark))(a, b));
  }

  private marksFromHomeOutward(): number[] {
    return [...this.marks].sort(ascendingBy((mark) => this.homeDistanceOf(mark)));
  }

  private openMarks(): number[] {
    return this.marks.filter((mark) => !this.isHeld(mark));
  }

  private offMarks(soldiers: readonly number[]): number[] {
    return soldiers.filter((square) => !this.markSet.has(square));
  }

  private isHeld(mark: number): boolean {
    return this.map.isHeldBy(this.memberId, mark);
  }

  private distanceBetween(square: number, mark: number): number {
    return valueOrInserted(this.pathDistancesByMark, mark, () => this.pathDistancesOf(this.squad.plan, mark))[square];
  }

  private homeDistanceOf(square: number): number {
    return this.map.board.manhattanDistance(this.home, square);
  }

  private rankOn(square: number): number {
    return coinRankOf(this.map.soldierOn(square)!.coin);
  }

  private followerRankOn(square: number): number {
    return this.map.soldierOn(square)!.coin === this.squad.coin ? 0 : 1;
  }
}

function squadsOf(map: KingdomMap, memberId: string): Squad[] {
  const squaresByCoin = groupedBy(map.squaresOf(memberId), (square) => map.commandingCoinOf(map.soldierOn(square)!));
  return [...squaresByCoin].map(([coin, squares]) => ({ coin, plan: map.planByCoinOf(memberId).get(coin)!, squares }));
}

export function marchGoalBySquareOf(map: KingdomMap, memberId: string, pathDistancesOf: PathDistancesOf): MarchGoalBySquare {
  return new Map(squadsOf(map, memberId).flatMap((squad) => [...new SquadOrders(map, memberId, squad, pathDistancesOf).marchGoalBySquare()]));
}
