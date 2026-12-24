import { coinKinds, coinRankOf, copperValueOf, soldiersPerFusion, type CoinKind } from "../../rules/rules";
import { groupedBy } from "../rowMath";
import { distanceField } from "./distanceField";
import { isWonByAttacker } from "./duel";
import { emptySoldierChange, type SoldierChange, type SoldierChangeByMember } from "./soldierChanges";
import { allSquares, manhattanDistance, neighboursOf, squaresByDistanceFrom } from "./squares";
import { valueOrInserted } from "./valueOrInserted";

export interface Soldier {
  id: string;
  memberId: string;
  coin: CoinKind;
}

export interface Territory {
  memberId: string;
  size: number;
}

interface Realm {
  home: number;
  targets: ReadonlySet<number>;
}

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

export class KingdomMap {
  private readonly soldierBySquare = allSquares.map((): Soldier | undefined => undefined);
  private readonly squaresByMember = new Map<string, Set<number>>();
  private readonly realmByMember = new Map<string, Realm>();
  private readonly homeOwnerBySquare = new Map<number, string>();
  private readonly targetDistancesByMember = new Map<string, readonly number[] | undefined>();
  private readonly recruitCountByMember = new Map<string, number>();
  private readonly movedSoldierIds = new Set<string>();
  private upcomingChangeByMember: SoldierChangeByMember = new Map();

  soldierOn(square: number): Soldier | undefined {
    return this.soldierBySquare[square];
  }

  homeOf(memberId: string): number | undefined {
    return this.realmByMember.get(memberId)?.home;
  }

  homeOwnerOf(square: number): string | undefined {
    return this.homeOwnerBySquare.get(square);
  }

  memberIds(): string[] {
    return [...this.realmByMember.keys()].sort();
  }

  squaresOf(memberId: string): number[] {
    return [...(this.squaresByMember.get(memberId) ?? [])].sort((a, b) => a - b);
  }

  soldierCoinsOf(memberId: string): CoinKind[] {
    return this.squaresOf(memberId).map((square) => this.coinOn(square));
  }

  upcomingChangeOf(memberId: string): SoldierChange {
    return this.upcomingChangeByMember.get(memberId) ?? emptySoldierChange();
  }

  setUpcomingChanges(changeByMember: SoldierChangeByMember): void {
    this.upcomingChangeByMember = changeByMember;
  }

  targetsOf(memberId: string): number[] {
    return [...(this.realmByMember.get(memberId)?.targets ?? [])];
  }

  openTargetsOf(memberId: string): number[] {
    return this.targetsOf(memberId).filter((square) => !this.isHeldBy(memberId, square));
  }

  heldTargetsOf(memberId: string): number[] {
    return this.targetsOf(memberId).filter((square) => this.isHeldBy(memberId, square));
  }

  isDefending(memberId: string): boolean {
    return this.targetDistancesOf(memberId) === undefined;
  }

  isStandingStill(square: number): boolean {
    const soldier = this.soldierOn(square);
    return soldier !== undefined && !this.movedSoldierIds.has(soldier.id);
  }

  needsHome(memberId: string): boolean {
    const home = this.homeOf(memberId);
    return home === undefined || (this.armySizeOf(memberId) === 0 && this.isHomeTaken(memberId));
  }

  isHomeTaken(memberId: string): boolean {
    const home = this.homeOf(memberId);
    const soldierAtHome = home === undefined ? undefined : this.soldierOn(home);
    return soldierAtHome !== undefined && soldierAtHome.memberId !== memberId;
  }

  vacantSquares(): number[] {
    return allSquares.filter((square) => this.isVacant(square));
  }

  territoryOwnerOf(square: number): string | undefined {
    const soldier = this.soldierOn(square);
    if (soldier) return soldier.memberId;
    const homeOwner = this.homeOwnerOf(square);
    if (homeOwner) return homeOwner;
    const neighbourOwnerIds = new Set(neighboursOf(square).flatMap((neighbour) => this.soldierOn(neighbour)?.memberId ?? []));
    return neighbourOwnerIds.size === 1 ? [...neighbourOwnerIds][0] : undefined;
  }

  territories(): Territory[] {
    const squaresByOwner = groupedBy(allSquares, (square) => this.territoryOwnerOf(square));
    return this.memberIds()
      .map((memberId) => ({ memberId, size: squaresByOwner.get(memberId)?.length ?? 0 }))
      .sort((a, b) => b.size - a.size);
  }

  settleHome(memberId: string, wantedSquare: number): void {
    if (!this.needsHome(memberId)) return;
    const home = squaresByDistanceFrom(wantedSquare).find((square) => this.isVacant(square));
    if (home === undefined) return;
    const previousHome = this.homeOf(memberId);
    if (previousHome !== undefined) this.homeOwnerBySquare.delete(previousHome);
    this.homeOwnerBySquare.set(home, memberId);
    this.realmByMember.set(memberId, { home, targets: new Set() });
    this.targetDistancesByMember.delete(memberId);
  }

  setTargets(memberId: string, targets: readonly number[]): void {
    const realm = this.realmByMember.get(memberId);
    if (!realm) return;
    this.realmByMember.set(memberId, { ...realm, targets: new Set(targets) });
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
    this.standStill(memberId);
    const targetDistances = this.targetDistancesOf(memberId);
    if (!targetDistances) return false;
    const distanceOf: DistanceOf = (square) => targetDistances[square];
    const heldTargets = new Set(this.heldTargetsOf(memberId));
    const walkerSquares = [...this.ownSquares(memberId)].filter((square) => !heldTargets.has(square)).sort(nearestFirst(distanceOf));
    const stepResults = walkerSquares.map((square) => this.stepCloser(square, distanceOf, moveMs));
    return stepResults.includes(true);
  }

  private standStill(memberId: string): void {
    for (const square of this.ownSquares(memberId)) this.movedSoldierIds.delete(this.soldierOn(square)!.id);
  }

  private nextRecruitId(memberId: string): string {
    const recruitCount = (this.recruitCountByMember.get(memberId) ?? 0) + 1;
    this.recruitCountByMember.set(memberId, recruitCount);
    return `${memberId}:${recruitCount}`;
  }

  private realmOf(memberId: string): Realm {
    return this.realmByMember.get(memberId)!;
  }

  private ownSquares(memberId: string): Set<number> {
    return valueOrInserted(this.squaresByMember, memberId, () => new Set());
  }

  private armySizeOf(memberId: string): number {
    return this.squaresByMember.get(memberId)?.size ?? 0;
  }

  private targetDistancesOf(memberId: string): readonly number[] | undefined {
    return valueOrInserted(this.targetDistancesByMember, memberId, () => {
      const openTargets = this.openTargetsOf(memberId);
      return openTargets.length > 0 ? distanceField(openTargets) : undefined;
    });
  }

  private objectiveDistanceOf(memberId: string): DistanceOf {
    const targetDistances = this.targetDistancesOf(memberId);
    if (targetDistances) return (square) => targetDistances[square];
    const { home } = this.realmOf(memberId);
    return (square) => manhattanDistance(square, home);
  }

  private placeSoldier(square: number, soldier: Soldier | undefined): void {
    const previous = this.soldierBySquare[square];
    if (previous) this.ownSquares(previous.memberId).delete(square);
    this.soldierBySquare[square] = soldier;
    if (soldier) this.ownSquares(soldier.memberId).add(square);
    for (const owner of [previous, soldier]) if (owner) this.forgetTargetDistancesIfTargeted(owner.memberId, square);
  }

  private forgetTargetDistancesIfTargeted(memberId: string, changedSquare: number): void {
    if (this.realmByMember.get(memberId)?.targets.has(changedSquare)) this.targetDistancesByMember.delete(memberId);
  }

  private isVacant(square: number): boolean {
    return this.soldierOn(square) === undefined && this.homeOwnerOf(square) === undefined;
  }

  private rankOn(square: number): number {
    return coinRankOf(this.coinOn(square));
  }

  private coinOn(square: number): CoinKind {
    return this.soldierBySquare[square]!.coin;
  }

  private spawnSquareOf(memberId: string): number | undefined {
    const { home } = this.realmOf(memberId);
    const reached = new Set([home]);
    const queue = [home];
    for (let head = 0; head < queue.length; head++) {
      const square = queue[head];
      if (this.soldierOn(square) === undefined) return square;
      for (const neighbour of neighboursOf(square)) {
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
    const squaresByCoin = groupedBy([...this.ownSquares(memberId)], (square) => this.coinOn(square));
    const fusedCoin = coinKinds.slice(0, -1).find((coin) => (squaresByCoin.get(coin)?.length ?? 0) >= soldiersPerFusion);
    if (!fusedCoin) return false;
    const rearmostOfKind = squaresByCoin.get(fusedCoin)!.sort(rearmostFirst(this.objectiveDistanceOf(memberId)));
    const [foremost, ...rest] = rearmostOfKind.slice(0, soldiersPerFusion).reverse();
    for (const square of rest) this.placeSoldier(square, undefined);
    this.placeSoldier(foremost, { ...this.soldierBySquare[foremost]!, coin: coinKinds[coinRankOf(fusedCoin) + 1] });
    return true;
  }

  private isHeldBy(memberId: string, square: number): boolean {
    return this.soldierOn(square)?.memberId === memberId;
  }

  private stepCloser(from: number, distanceOf: DistanceOf, moveMs: number): boolean {
    const memberId = this.soldierOn(from)!.memberId;
    const closerSquares = neighboursOf(from)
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
    const isWon = isWonByAttacker(
      { memberId: attacker.memberId, value: copperValueOf(attacker.coin) },
      { memberId: defender.memberId, value: copperValueOf(defender.coin) },
      this.isStandingStill(to),
      { moveMs, from, to },
    );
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
