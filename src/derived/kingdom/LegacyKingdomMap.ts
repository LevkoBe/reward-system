import { coinKinds, coinRankOf, copperValueOf, defendingMultiplier, soldiersPerFusion, type CoinKind } from "../../rules/rules";
import { groupedBy } from "../rowMath";
import { textHash } from "../textHash";
import type { Board } from "./Board";
import { hashedUnit } from "./hashedUnit";
import type { Soldier } from "./KingdomMap";
import { valueOrInserted } from "./valueOrInserted";

type DistanceOf = (square: number) => number;
type SquareOrder = (a: number, b: number) => number;

function nearestFirst(distanceOf: DistanceOf): SquareOrder {
  return (a, b) => distanceOf(a) - distanceOf(b) || a - b;
}

function rearmostFirst(distanceOf: DistanceOf): SquareOrder {
  return (a, b) => distanceOf(b) - distanceOf(a) || a - b;
}

function firstInOrder(squares: Iterable<number>, order: SquareOrder): number | undefined {
  let first: number | undefined;
  for (const square of squares) if (first === undefined || order(square, first) < 0) first = square;
  return first;
}

function strongestFirst(coins: readonly CoinKind[]): CoinKind[] {
  return [...coins].sort((a, b) => coinRankOf(b) - coinRankOf(a));
}

function attackerWinChance(attackerValue: number, defenderValue: number, isDefending: boolean): number {
  const defense = defenderValue * (isDefending ? defendingMultiplier : 1);
  return attackerValue / (attackerValue + defense);
}

export class LegacyKingdomMap {
  private readonly soldierBySquare: (Soldier | undefined)[];
  private readonly squaresByMember = new Map<string, Set<number>>();
  private readonly homeByMember = new Map<string, number>();
  private readonly targetsByMember = new Map<string, ReadonlySet<number>>();
  private readonly homeOwnerBySquare = new Map<number, string>();
  private readonly targetDistancesByMember = new Map<string, readonly number[] | undefined>();
  private readonly recruitCountByMember = new Map<string, number>();
  private readonly movedSoldierIds = new Set<string>();

  constructor(readonly board: Board) {
    this.soldierBySquare = board.squares.map(() => undefined);
  }

  soldierOn(square: number): Soldier | undefined {
    return this.soldierBySquare[square];
  }

  homeOf(memberId: string): number | undefined {
    return this.homeByMember.get(memberId);
  }

  memberIds(): string[] {
    return [...this.homeByMember.keys()].sort();
  }

  squaresOf(memberId: string): number[] {
    return [...(this.squaresByMember.get(memberId) ?? [])].sort((a, b) => a - b);
  }

  targetsOf(memberId: string): number[] {
    return [...(this.targetsByMember.get(memberId) ?? [])];
  }

  recruitCountOf(memberId: string): number {
    return this.recruitCountByMember.get(memberId) ?? 0;
  }

  isStandingStill(square: number): boolean {
    const soldier = this.soldierOn(square);
    return soldier !== undefined && !this.movedSoldierIds.has(soldier.id);
  }

  settleHome(memberId: string, wantedSquare: number): void {
    if (!this.needsHome(memberId)) return;
    const home = this.board.squaresByDistanceFrom(wantedSquare).find((square) => this.isVacant(square));
    if (home === undefined) return;
    const previousHome = this.homeOf(memberId);
    if (previousHome !== undefined) this.homeOwnerBySquare.delete(previousHome);
    this.homeOwnerBySquare.set(home, memberId);
    this.homeByMember.set(memberId, home);
    this.targetsByMember.set(memberId, new Set());
    this.targetDistancesByMember.delete(memberId);
  }

  setTargets(memberId: string, targets: readonly number[]): void {
    if (!this.homeByMember.has(memberId)) return;
    this.targetsByMember.set(memberId, new Set(targets));
    this.targetDistancesByMember.delete(memberId);
  }

  reinforce(memberId: string, coins: readonly CoinKind[]): void {
    if (this.isHomeTaken(memberId)) return;
    for (const coin of strongestFirst(coins)) {
      const square = this.spawnSquareOf(memberId) ?? (this.fuse(memberId) ? this.spawnSquareOf(memberId) : undefined);
      if (square !== undefined) this.placeSoldier(square, { id: this.nextRecruitId(memberId), memberId, coin });
    }
  }

  kill(memberId: string, coin: CoinKind): void {
    const rearmost = rearmostFirst(this.objectiveDistanceOf(memberId));
    const candidates = [...this.ownSquares(memberId)].filter((square) => this.rankOn(square) >= coinRankOf(coin));
    const victim = firstInOrder(candidates, (a, b) => this.rankOn(a) - this.rankOn(b) || rearmost(a, b));
    if (victim !== undefined) this.placeSoldier(victim, undefined);
  }

  march(memberId: string, moveMs: number): boolean {
    for (const square of this.ownSquares(memberId)) this.movedSoldierIds.delete(this.soldierOn(square)!.id);
    const targetDistances = this.targetDistancesOf(memberId);
    if (!targetDistances) return false;
    const distanceOf: DistanceOf = (square) => targetDistances[square];
    const walkerSquares = [...this.ownSquares(memberId)].filter((square) => !this.isHeldTarget(memberId, square)).sort(nearestFirst(distanceOf));
    const stepResults = walkerSquares.map((square) => this.stepCloser(square, distanceOf, moveMs));
    return stepResults.includes(true);
  }

  private needsHome(memberId: string): boolean {
    return !this.homeByMember.has(memberId) || ((this.squaresByMember.get(memberId)?.size ?? 0) === 0 && this.isHomeTaken(memberId));
  }

  private isHomeTaken(memberId: string): boolean {
    const home = this.homeOf(memberId);
    const soldierAtHome = home === undefined ? undefined : this.soldierOn(home);
    return soldierAtHome !== undefined && soldierAtHome.memberId !== memberId;
  }

  private isHeldBy(memberId: string, square: number): boolean {
    return this.soldierOn(square)?.memberId === memberId;
  }

  private isHeldTarget(memberId: string, square: number): boolean {
    return this.targetsByMember.get(memberId)!.has(square) && this.isHeldBy(memberId, square);
  }

  private nextRecruitId(memberId: string): string {
    const recruitCount = this.recruitCountOf(memberId) + 1;
    this.recruitCountByMember.set(memberId, recruitCount);
    return `${memberId}:${recruitCount}`;
  }

  private ownSquares(memberId: string): Set<number> {
    return valueOrInserted(this.squaresByMember, memberId, () => new Set());
  }

  private targetDistancesOf(memberId: string): readonly number[] | undefined {
    return valueOrInserted(this.targetDistancesByMember, memberId, () => {
      const openTargets = this.targetsOf(memberId).filter((square) => !this.isHeldBy(memberId, square));
      return openTargets.length > 0 ? this.stepCountsTo(openTargets) : undefined;
    });
  }

  private stepCountsTo(targets: readonly number[]): readonly number[] {
    const distances = this.board.squares.map(() => Infinity);
    const queue = [...targets];
    for (const target of targets) distances[target] = 0;
    for (let head = 0; head < queue.length; head++) {
      const square = queue[head];
      for (const neighbour of this.board.neighboursOf(square)) {
        if (distances[neighbour] !== Infinity) continue;
        distances[neighbour] = distances[square] + 1;
        queue.push(neighbour);
      }
    }
    return distances;
  }

  private objectiveDistanceOf(memberId: string): DistanceOf {
    const targetDistances = this.targetDistancesOf(memberId);
    if (targetDistances) return (square) => targetDistances[square];
    const home = this.homeOf(memberId)!;
    return (square) => this.board.manhattanDistance(square, home);
  }

  private placeSoldier(square: number, soldier: Soldier | undefined): void {
    const previous = this.soldierBySquare[square];
    if (previous) this.ownSquares(previous.memberId).delete(square);
    this.soldierBySquare[square] = soldier;
    if (soldier) this.ownSquares(soldier.memberId).add(square);
    for (const owner of [previous, soldier]) if (owner && this.targetsByMember.get(owner.memberId)?.has(square)) this.targetDistancesByMember.delete(owner.memberId);
  }

  private isVacant(square: number): boolean {
    return this.soldierOn(square) === undefined && !this.homeOwnerBySquare.has(square);
  }

  private rankOn(square: number): number {
    return coinRankOf(this.soldierBySquare[square]!.coin);
  }

  private spawnSquareOf(memberId: string): number | undefined {
    const home = this.homeOf(memberId)!;
    const reached = new Set([home]);
    const queue = [home];
    for (let head = 0; head < queue.length; head++) {
      const square = queue[head];
      if (this.soldierOn(square) === undefined) return square;
      for (const neighbour of this.board.neighboursOf(square)) {
        const isPassable = this.soldierOn(neighbour) === undefined || this.isHeldBy(memberId, neighbour);
        if (isPassable && !reached.has(neighbour)) {
          reached.add(neighbour);
          queue.push(neighbour);
        }
      }
    }
    return undefined;
  }

  private fuse(memberId: string): boolean {
    const squaresByCoin = groupedBy([...this.ownSquares(memberId)], (square) => this.soldierBySquare[square]!.coin);
    const fusedCoin = coinKinds.slice(0, -1).find((coin) => (squaresByCoin.get(coin)?.length ?? 0) >= soldiersPerFusion);
    if (!fusedCoin) return false;
    const rearmostOfKind = squaresByCoin.get(fusedCoin)!.sort(rearmostFirst(this.objectiveDistanceOf(memberId)));
    const [foremost, ...rest] = rearmostOfKind.slice(0, soldiersPerFusion).reverse();
    for (const square of rest) this.placeSoldier(square, undefined);
    this.placeSoldier(foremost, { ...this.soldierBySquare[foremost]!, coin: coinKinds[coinRankOf(fusedCoin) + 1] });
    return true;
  }

  private stepCloser(from: number, distanceOf: DistanceOf, moveMs: number): boolean {
    const memberId = this.soldierOn(from)!.memberId;
    const closerSquares = this.board
      .neighboursOf(from)
      .filter((neighbour) => distanceOf(neighbour) < distanceOf(from))
      .sort((a, b) => a - b);
    const freeSquare = closerSquares.find((square) => this.soldierOn(square) === undefined);
    if (freeSquare !== undefined) {
      this.moveSoldier(from, freeSquare);
      return true;
    }
    const enemySquare = closerSquares.find((square) => !this.isHeldBy(memberId, square));
    if (enemySquare === undefined) return false;
    this.attack(from, enemySquare, moveMs);
    return true;
  }

  private attack(from: number, to: number, moveMs: number): void {
    const attacker = this.soldierBySquare[from]!;
    const defender = this.soldierBySquare[to]!;
    const roll = hashedUnit([moveMs, from, to, textHash(attacker.memberId), textHash(defender.memberId)]);
    const isWon = roll < attackerWinChance(copperValueOf(attacker.coin), copperValueOf(defender.coin), this.isStandingStill(to));
    this.placeSoldier(from, undefined);
    if (isWon) this.placeSoldier(to, attacker);
    this.movedSoldierIds.add(attacker.id);
  }

  private moveSoldier(from: number, to: number): void {
    const soldier = this.soldierBySquare[from]!;
    this.placeSoldier(from, undefined);
    this.placeSoldier(to, soldier);
    this.movedSoldierIds.add(soldier.id);
  }
}
