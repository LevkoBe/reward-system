import { highestTroopFirst, type ContactKind, type DutyKind, type GoalKind, type ProtectedPlaceKind, type Troop } from "../../rules/rules";
import { drawnPathsOf, type DrawnPath } from "./drawnPaths";
import type { KingdomMap, Plan } from "./KingdomMap";
import { PathCrew, PathCrews } from "./pathCrews";
import { ascendingBy, type SquareOrder } from "./squareOrder";
import { valueOrInserted } from "./valueOrInserted";

export type PathDistancesOf = (contact: ContactKind | undefined, goal: number, path?: DrawnPath) => readonly number[];

interface Squad {
  plan: Plan;
  squares: number[];
}

export interface MarchGoal {
  square: number;
  staysBeside: boolean;
  distances: readonly number[];
}

type GoalBySquare = Map<number, number>;
type MarchGoalBySquare = Map<number, MarchGoal>;
type CanTakeMark = (square: number, mark: number) => boolean;

function closestPairGoals(soldiers: readonly number[], places: readonly number[], distanceBetween: (square: number, place: number) => number): GoalBySquare {
  const pairs = soldiers
    .flatMap((square) => places.map((place) => ({ square, place, distance: distanceBetween(square, place) })))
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
    private readonly isTaken: (mark: number) => boolean,
  ) {
    this.home = map.homeOf(memberId)!;
    this.marks = [...new Set(squad.plan.targets)];
    this.markSet = new Set(this.marks);
  }

  marchGoalBySquare(): MarchGoalBySquare {
    return this.goalsByKind[this.squad.plan.strategy.goal](this.squad.squares);
  }

  squaresOnMarks(): number[] {
    return this.squad.squares.filter((square) => this.markSet.has(square));
  }

  goalsBesideMarks(): MarchGoalBySquare {
    return this.sendsEveryone() ? this.marchGoals(this.closestMarkGoals(this.offMarks(this.squad.squares)), true) : new Map();
  }

  private marchGoals(goalBySquare: GoalBySquare, staysBeside = false): MarchGoalBySquare {
    return new Map([...goalBySquare].map(([square, goal]) => [square, { square: goal, staysBeside, distances: this.distancesTo(goal) }]));
  }

  private readonly nearestHomeFirst: SquareOrder = ascendingBy((square) => this.homeDistanceOf(square));

  private readonly isOffMark = (square: number): boolean => !this.markSet.has(square);

  private readonly isOffMarkOrNearerHome: CanTakeMark = (square, mark) => this.isOffMark(square) || this.nearestHomeFirst(mark, square) < 0;

  private readonly isFurtherOut: CanTakeMark = (square, mark) =>
    square !== mark && this.homeDistanceOf(mark) === this.homeDistanceOf(square) + this.map.board.manhattanDistance(square, mark);

  private readonly goalsByKind: Record<GoalKind, (soldiers: readonly number[]) => MarchGoalBySquare> = {
    nearestWarrior: (soldiers) => this.marchGoals(closestPairGoals(this.offMarks(soldiers), this.openMarks(), (square, mark) => this.distanceBetween(square, mark))),
    nearHome: (soldiers) => this.rankedGoals(soldiers, this.marksFromHomeOutward(), [this.leavesForBetter() ? this.isOffMarkOrNearerHome : this.isOffMark]),
    farFromHome: (soldiers) =>
      this.rankedGoals(soldiers, this.marksFromHomeOutward().reverse(), this.leavesForBetter() ? [this.isFurtherOut, this.isOffMark] : [this.isOffMark]),
    path: (soldiers) => this.pathGoals(soldiers),
  };

  private rankedGoals(soldiers: readonly number[], bestMarksFirst: readonly number[], passes: readonly CanTakeMark[]): MarchGoalBySquare {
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
    return this.marchGoals(goalBySquare);
  }

  private pathGoals(soldiers: readonly number[]): MarchGoalBySquare {
    const unfinishedPaths = drawnPathsOf(this.map.board, this.squad.plan.targets).filter(({ marksFromEnd }) => marksFromEnd.some((mark) => !this.isTaken(mark)));
    const crews = new PathCrews(unfinishedPaths.map((path) => this.crewFor(path)), this.sendsEveryone());
    crews.keepOnTheirPaths(soldiers);
    crews.sendToCheapestPaths(this.offMarks(soldiers).filter((square) => !crews.isOnOpenPath(square)));
    return crews.marchGoalBySquare();
  }

  private crewFor(path: DrawnPath): PathCrew {
    const filledCount = path.marksFromEnd.findIndex((mark) => !this.isTaken(mark));
    const square = path.marksFromEnd[filledCount];
    return new PathCrew(this.map.board, path, filledCount, { square, staysBeside: false, distances: this.pathDistancesOf(this.squad.plan.strategy.contact, square, path) });
  }

  private closestMarkGoals(squares: readonly number[]): GoalBySquare {
    const goalBySquare: GoalBySquare = new Map();
    const emptyMarks = this.marks.filter((mark) => !this.map.isHeldBy(this.memberId, mark));
    for (const square of squares) {
      const goal = this.closestReachable(emptyMarks, square) ?? this.closestReachable(this.marks, square);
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

  private sendsEveryone(): boolean {
    return this.squad.plan.strategy.headcount === "all";
  }

  private leavesForBetter(): boolean {
    return this.squad.plan.strategy.onReached === "findBetter";
  }

  private distanceBetween(square: number, mark: number): number {
    return this.map.marchDistanceFrom(square, this.distancesTo(mark));
  }

  private distancesTo(mark: number): readonly number[] {
    return valueOrInserted(this.pathDistancesByMark, mark, () => this.pathDistancesOf(this.squad.plan.strategy.contact, mark));
  }

  private homeDistanceOf(square: number): number {
    return this.map.board.manhattanDistance(this.home, square);
  }
}

const markDuties = ["ownMarks", "sharedMarks"] as const;
type MarkDuty = (typeof markDuties)[number];

function isMarkDuty(duty: DutyKind): duty is MarkDuty {
  return (markDuties as readonly DutyKind[]).includes(duty);
}

class ArmyOrders {
  private readonly goalBySquare: MarchGoalBySquare = new Map();
  private readonly settledSquares = new Set<number>();
  private readonly claimedPlaces = new Set<number>();
  private readonly ownSquares: readonly number[];

  constructor(
    private readonly map: KingdomMap,
    private readonly memberId: string,
    private readonly pathDistancesOf: PathDistancesOf,
  ) {
    this.ownSquares = map.squaresOf(memberId);
  }

  marchGoalBySquare(): MarchGoalBySquare {
    const { duties } = this.map.prioritiesOf(this.memberId);
    for (const duty of duties) {
      if (isMarkDuty(duty)) this.assignMarks(duty);
      else this.assignGuards(duty);
    }
    for (const duty of duties.filter(isMarkDuty)) this.sendSparesBesideMarks(duty);
    return this.goalBySquare;
  }

  private readonly squadsByDuty: Record<MarkDuty, () => Squad[]> = {
    ownMarks: () =>
      highestTroopFirst.flatMap((troop) => {
        const plan = this.planOf(troop);
        if (troop === "all" || !plan?.targets.length) return [];
        return [{ plan, squares: this.freeSquares().filter((square) => this.troopOn(square) === troop) }];
      }),
    sharedMarks: () => {
      const plan = this.planOf("all");
      return plan?.targets.length ? [{ plan, squares: this.freeSquares().filter((square) => this.helpsWithSharedMarks(square)) }] : [];
    },
  };

  private assignMarks(duty: MarkDuty): void {
    const { higherCoinFirst } = this.map.prioritiesOf(this.memberId);
    const isTakenByDuty: Record<MarkDuty, (squad: Squad, mark: number) => boolean> = {
      ownMarks: ({ squares }, mark) => squares.includes(mark) || (!higherCoinFirst && this.isOnOwnMark(mark)),
      sharedMarks: (_squad, mark) => this.isFree(mark),
    };
    const newClaims: number[] = [];
    for (const squad of this.squadsByDuty[duty]()) {
      const orders = this.ordersFor(squad, (mark) => this.claimedPlaces.has(mark) || isTakenByDuty[duty](squad, mark));
      const goals = orders.marchGoalBySquare();
      const heldMarks = orders.squaresOnMarks().filter((square) => !goals.has(square) && !this.claimedPlaces.has(square));
      for (const [square, goal] of goals) this.goalBySquare.set(square, goal);
      for (const mark of heldMarks) this.settledSquares.add(mark);
      newClaims.push(...heldMarks, ...[...goals.values()].map(({ square }) => square));
      if (higherCoinFirst) this.claim(newClaims);
    }
    this.claim(newClaims);
  }

  private assignGuards(kind: ProtectedPlaceKind): void {
    const places = this.map.protectedPlacesOf(this.memberId, kind).filter((place) => !this.claimedPlaces.has(place));
    this.claim(places);
    const guardedPlaces = places.filter((place) => this.isFree(place));
    for (const place of guardedPlaces) this.settledSquares.add(place);
    const unguardedPlaces = places.filter((place) => !this.settledSquares.has(place));
    const goals = closestPairGoals(this.freeSquares(), unguardedPlaces, (square, place) => this.map.marchDistanceFrom(square, this.distancesFor(square, place)));
    for (const [square, place] of goals) this.goalBySquare.set(square, { square: place, staysBeside: false, distances: this.distancesFor(square, place) });
  }

  private sendSparesBesideMarks(duty: MarkDuty): void {
    for (const squad of this.squadsByDuty[duty]()) {
      const goals = this.ordersFor(squad, (mark) => this.claimedPlaces.has(mark)).goalsBesideMarks();
      for (const [square, goal] of goals) this.goalBySquare.set(square, goal);
    }
  }

  private ordersFor(squad: Squad, isTaken: (mark: number) => boolean): SquadOrders {
    return new SquadOrders(this.map, this.memberId, squad, this.pathDistancesOf, isTaken);
  }

  private claim(places: readonly number[]): void {
    for (const place of places) this.claimedPlaces.add(place);
  }

  private freeSquares(): number[] {
    return this.ownSquares.filter((square) => this.isFree(square));
  }

  private isFree(square: number): boolean {
    return this.map.isHeldBy(this.memberId, square) && !this.goalBySquare.has(square) && !this.settledSquares.has(square);
  }

  private helpsWithSharedMarks(square: number): boolean {
    const troop = this.troopOn(square);
    if (troop === undefined || troop === "all") return troop === "all";
    const { targets, strategy } = this.planOf(troop)!;
    return targets.length > 0 && strategy.headcount === "all";
  }

  private isOnOwnMark(square: number): boolean {
    const troop = this.troopOn(square);
    return troop !== undefined && troop !== "all" && this.planOf(troop)!.targets.includes(square);
  }

  private troopOn(square: number): Troop | undefined {
    const soldier = this.map.soldierOn(square);
    return soldier?.memberId === this.memberId ? this.map.commandingTroopOf(soldier) : undefined;
  }

  private planOf(troop: Troop): Plan | undefined {
    return this.map.planByTroopOf(this.memberId).get(troop);
  }

  private distancesFor(square: number, place: number): readonly number[] {
    return this.pathDistancesOf(this.map.planFor(this.map.soldierOn(square)!)?.strategy.contact, place);
  }
}

export function marchGoalBySquareOf(map: KingdomMap, memberId: string, pathDistancesOf: PathDistancesOf): MarchGoalBySquare {
  return new ArmyOrders(map, memberId, pathDistancesOf).marchGoalBySquare();
}
