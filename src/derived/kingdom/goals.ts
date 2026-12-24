import { coinRankOf, type GoalKind } from "../../rules/rules";
import { groupedBy, sum } from "../rowMath";
import type { KingdomMap, Plan } from "./KingdomMap";

export type PathDistancesOf = (plan: Plan, goal: number) => readonly number[];

interface PlanSquad {
  plan: Plan;
  squares: number[];
}

interface Assignment {
  map: KingdomMap;
  memberId: string;
  walkers: readonly number[];
  openTargets: readonly number[];
  distanceBetween: (square: number, target: number) => number;
}

type GoalBySquare = Map<number, number>;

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
  for (const square of assignment.walkers) {
    const goal = nearestTargetOf(square, assignment);
    if (goal !== undefined) goalBySquare.set(square, goal);
  }
  return goalBySquare;
}

function spreadGoals({ walkers, openTargets, distanceBetween }: Assignment): GoalBySquare {
  const pairs = walkers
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

function togetherGoals({ walkers, openTargets, distanceBetween }: Assignment): GoalBySquare {
  const totalDistanceByTarget = new Map(openTargets.map((target) => [target, sum(walkers.map((square) => distanceBetween(square, target)))]));
  const reachable = openTargets.filter((target) => totalDistanceByTarget.get(target) !== Infinity);
  const goal = reachable.sort((a, b) => totalDistanceByTarget.get(a)! - totalDistanceByTarget.get(b)! || a - b)[0];
  return sameGoalForAll(walkers, goal);
}

function nearHomeGoals({ map, memberId, walkers, openTargets }: Assignment): GoalBySquare {
  const home = map.homeOf(memberId)!;
  const homeDistanceOf = (target: number) => map.board.manhattanDistance(home, target);
  const goal = [...openTargets].sort((a, b) => homeDistanceOf(a) - homeDistanceOf(b) || a - b)[0];
  return sameGoalForAll(walkers, goal);
}

const goalsByKind: Record<GoalKind, (assignment: Assignment) => GoalBySquare> = {
  nearest: nearestGoals,
  spread: spreadGoals,
  together: togetherGoals,
  nearHome: nearHomeGoals,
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
  const targets = new Set(plan.targets);
  const walkers = squad.squares.filter((square) => !garrison.includes(square) && !targets.has(square));
  const openTargets = plan.targets.filter((target) => !map.isHeldBy(memberId, target));
  const pathDistancesByTarget = new Map(openTargets.map((target) => [target, pathDistancesOf(plan, target)]));
  const assignment: Assignment = {
    map,
    memberId,
    walkers,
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
