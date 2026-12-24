import { coinRankOf, type GoalKind } from "../../rules/rules";
import { groupedBy } from "../rowMath";
import type { KingdomMap, Plan } from "./KingdomMap";

export type PathDistancesOf = (plan: Plan, goal: number) => readonly number[];

interface PlanSquad {
  plan: Plan;
  squares: number[];
}

interface Assignment {
  map: KingdomMap;
  memberId: string;
  soldiers: readonly number[];
  targets: readonly number[];
  openTargets: readonly number[];
  distanceBetween: (square: number, target: number) => number;
}

type GoalBySquare = Map<number, number>;

function walkersOf({ soldiers, targets }: Assignment): number[] {
  const targetSet = new Set(targets);
  return soldiers.filter((square) => !targetSet.has(square));
}

function homeDistanceOf({ map, memberId }: Assignment): (square: number) => number {
  const home = map.homeOf(memberId)!;
  return (square) => map.board.manhattanDistance(home, square);
}

function nearestTargetOf(square: number, { openTargets, distanceBetween }: Assignment): number | undefined {
  let nearest: number | undefined;
  for (const target of openTargets) {
    const distance = distanceBetween(square, target);
    if (distance === Infinity) continue;
    if (nearest === undefined || distance < distanceBetween(square, nearest)) nearest = target;
  }
  return nearest;
}

function sameGoalForAll(walkers: readonly number[], goal: number | undefined): GoalBySquare {
  return new Map(goal === undefined ? [] : walkers.map((square) => [square, goal]));
}

function nearestGoals(assignment: Assignment): GoalBySquare {
  const goalBySquare: GoalBySquare = new Map();
  for (const square of walkersOf(assignment)) {
    const goal = nearestTargetOf(square, assignment);
    if (goal !== undefined) goalBySquare.set(square, goal);
  }
  return goalBySquare;
}

function spreadGoals(assignment: Assignment): GoalBySquare {
  const { openTargets, distanceBetween } = assignment;
  const pairs = walkersOf(assignment)
    .flatMap((square) => openTargets.map((target) => ({ square, target, distance: distanceBetween(square, target) })))
    .filter(({ distance }) => distance !== Infinity)
    .sort((a, b) => a.distance - b.distance || a.target - b.target || a.square - b.square);
  const goalBySquare: GoalBySquare = new Map();
  const takenTargets = new Set<number>();
  for (const { square, target } of pairs) {
    if (goalBySquare.has(square) || takenTargets.has(target)) continue;
    goalBySquare.set(square, target);
    takenTargets.add(target);
  }
  return goalBySquare;
}

function targetsFromHomeOutward(assignment: Assignment, targets: readonly number[]): number[] {
  const distanceOf = homeDistanceOf(assignment);
  return [...targets].sort((a, b) => distanceOf(a) - distanceOf(b) || a - b);
}

function oneWalkerPerTargetInOrder(assignment: Assignment, orderedTargets: readonly number[]): GoalBySquare {
  const freeWalkers = new Set(walkersOf(assignment));
  const goalBySquare: GoalBySquare = new Map();
  for (const target of orderedTargets) {
    const distanceOf = (square: number) => assignment.distanceBetween(square, target);
    const reachable = [...freeWalkers].filter((square) => distanceOf(square) !== Infinity);
    const nearest = reachable.sort((a, b) => distanceOf(a) - distanceOf(b) || a - b)[0];
    if (nearest === undefined) continue;
    goalBySquare.set(nearest, target);
    freeWalkers.delete(nearest);
  }
  return goalBySquare;
}

function nearHomeGoals(assignment: Assignment): GoalBySquare {
  return oneWalkerPerTargetInOrder(assignment, targetsFromHomeOutward(assignment, assignment.openTargets));
}

function farFromHomeGoals(assignment: Assignment): GoalBySquare {
  return oneWalkerPerTargetInOrder(assignment, targetsFromHomeOutward(assignment, assignment.openTargets).reverse());
}

function pathGoals(assignment: Assignment): GoalBySquare {
  const pathMarks = targetsFromHomeOutward(assignment, assignment.targets);
  const open = new Set(assignment.openTargets);
  let goalIndex = pathMarks.length - 1;
  while (goalIndex >= 0 && !open.has(pathMarks[goalIndex])) goalIndex--;
  if (goalIndex < 0) return new Map();
  const goal = pathMarks[goalIndex];
  const holdingMarks = new Set(pathMarks.slice(goalIndex + 1));
  const walkers = assignment.soldiers.filter((square) => !holdingMarks.has(square) && assignment.distanceBetween(square, goal) !== Infinity);
  return sameGoalForAll(walkers, goal);
}

const goalsByKind: Record<GoalKind, (assignment: Assignment) => GoalBySquare> = {
  nearest: nearestGoals,
  spread: spreadGoals,
  path: pathGoals,
  nearHome: nearHomeGoals,
  farFromHome: farFromHomeGoals,
};

function squadsOf(map: KingdomMap, memberId: string): PlanSquad[] {
  const squaresByPlan = groupedBy(map.squaresOf(memberId), (square) => map.planFor(map.soldierOn(square)!));
  return [...squaresByPlan].map(([plan, squares]) => ({ plan, squares }));
}

function garrisonOf(map: KingdomMap, memberId: string, { plan, squares }: PlanSquad): number[] {
  const home = map.homeOf(memberId)!;
  const rankOf = (square: number) => coinRankOf(map.soldierOn(square)!.coin);
  const homeDistanceOf = (square: number) => map.board.manhattanDistance(square, home);
  return [...squares]
    .sort((a, b) => rankOf(b) - rankOf(a) || homeDistanceOf(a) - homeDistanceOf(b) || a - b)
    .slice(0, plan.strategy.garrison);
}

function squadGoals(map: KingdomMap, memberId: string, squad: PlanSquad, pathDistancesOf: PathDistancesOf): GoalBySquare {
  const { plan } = squad;
  const garrison = garrisonOf(map, memberId, squad);
  const soldiers = squad.squares.filter((square) => !garrison.includes(square));
  const openTargets = plan.targets.filter((target) => !map.isHeldBy(memberId, target));
  const pathDistancesByTarget = new Map(openTargets.map((target) => [target, pathDistancesOf(plan, target)]));
  const assignment: Assignment = {
    map,
    memberId,
    soldiers,
    targets: plan.targets,
    openTargets,
    distanceBetween: (square, target) => pathDistancesByTarget.get(target)![square],
  };
  const goalBySquare = goalsByKind[plan.strategy.goal](assignment);
  const home = map.homeOf(memberId)!;
  for (const square of garrison) goalBySquare.set(square, home);
  return goalBySquare;
}

export function goalBySquareOf(map: KingdomMap, memberId: string, pathDistancesOf: PathDistancesOf): GoalBySquare {
  const goalBySquare: GoalBySquare = new Map();
  for (const squad of squadsOf(map, memberId)) {
    for (const [square, goal] of squadGoals(map, memberId, squad, pathDistancesOf)) goalBySquare.set(square, goal);
  }
  return goalBySquare;
}
