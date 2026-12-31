import {
  coinKinds,
  coinRankOf,
  defaultPriorities,
  highestTroopFirst,
  protectedPlaceKinds,
  roadSpeedOf,
  soldiersPerFusion,
  winningTerritoryShare,
  type BuildingKind,
  type CoinKind,
  type Priorities,
  type ProtectedPlaceKind,
  type Season,
  type Strategy,
  type Troop,
} from "../../rules/rules";
import { groupedBy } from "../rowMath";
import type { Board } from "./Board";
import { pathDistancesTo } from "./pathDistances";
import { emptySoldierChange, type SoldierChange, type SoldierChangeByMember } from "./soldierChanges";
import { valueOrInserted } from "./valueOrInserted";

export interface Soldier {
  id: string;
  memberId: string;
  coin: CoinKind;
}

export interface Structure {
  memberId: string;
  coin: CoinKind;
}

export interface Territory {
  memberId: string;
  size: number;
  sharePercent: number;
}

export interface Winner {
  memberId: string;
  atMs: number;
}

export interface Plan {
  targets: readonly number[];
  strategy: Strategy;
}

export type PlanByTroop = ReadonlyMap<Troop, Plan>;

export interface MarchOrder extends Plan {
  troop: Troop;
  priorities: Priorities;
}

export interface Realm {
  home: number;
  planByTroop: PlanByTroop;
  priorities: Priorities;
}

export interface KingdomGameInfo {
  game: number;
  season: Season;
  startsAtMs: number;
}

type DistanceOf = (square: number) => number;
type SquareOrder = (a: number, b: number) => number;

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

export const noPlans: PlanByTroop = new Map();

export class KingdomMap {
  private readonly soldierBySquare: (Soldier | undefined)[];
  private readonly squaresByMember = new Map<string, Set<number>>();
  private readonly realmByMember = new Map<string, Realm>();
  private readonly homeOwnerBySquare = new Map<number, string>();
  private readonly roadCoinBySquare = new Map<number, CoinKind>();
  private readonly structureBySquare = new Map<number, Structure>();
  private readonly recruitCountByMember = new Map<string, number>();
  private readonly pathDistancesByGoal = new Map<number, readonly number[]>();
  private readonly appliedOrderIdSet = new Set<string>();
  private stillSoldierIds = new Set<string>();
  private upcomingChangeByMember: SoldierChangeByMember = new Map();
  private winnerOrUndefined: Winner | undefined;

  constructor(
    readonly board: Board,
    readonly gameInfo: KingdomGameInfo,
  ) {
    this.soldierBySquare = board.squares.map(() => undefined);
  }

  get winner(): Winner | undefined {
    return this.winnerOrUndefined;
  }

  hasApplied(orderId: string): boolean {
    return this.appliedOrderIdSet.has(orderId);
  }

  soldierOn(square: number): Soldier | undefined {
    return this.soldierBySquare[square];
  }

  roadCoinOn(square: number): CoinKind | undefined {
    return this.roadCoinBySquare.get(square);
  }

  structureOn(square: number): Structure | undefined {
    return this.structureBySquare.get(square);
  }

  fortsOf(memberId: string): number[] {
    return [...this.structureBySquare].filter(([, structure]) => structure.memberId === memberId).map(([square]) => square);
  }

  speedOn(square: number): number {
    const roadCoin = this.roadCoinOn(square);
    return roadCoin ? roadSpeedOf(roadCoin) : 1;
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
    return this.squaresOf(memberId).map((square) => this.soldierOn(square)!.coin);
  }

  allSoldierSquares(): number[] {
    return this.board.squares.filter((square) => this.soldierOn(square) !== undefined);
  }

  roadSquares(): number[] {
    return [...this.roadCoinBySquare.keys()].sort((a, b) => a - b);
  }

  upcomingChangeOf(memberId: string): SoldierChange {
    return this.upcomingChangeByMember.get(memberId) ?? emptySoldierChange();
  }

  setUpcomingChanges(changeByMember: SoldierChangeByMember): void {
    this.upcomingChangeByMember = changeByMember;
  }

  planByTroopOf(memberId: string): PlanByTroop {
    return this.realmByMember.get(memberId)?.planByTroop ?? noPlans;
  }

  commandingTroopOf({ memberId, coin }: Soldier): Troop | undefined {
    const planByTroop = this.planByTroopOf(memberId);
    if (planByTroop.has(coin)) return coin;
    return planByTroop.has("all") ? "all" : undefined;
  }

  planFor(soldier: Soldier): Plan | undefined {
    const planByTroop = this.planByTroopOf(soldier.memberId);
    return planByTroop.get(soldier.coin) ?? planByTroop.get("all");
  }

  prioritiesOf(memberId: string): Priorities {
    return this.realmByMember.get(memberId)?.priorities ?? defaultPriorities;
  }

  planAfterMarch(memberId: string, { troop, targets, strategy }: MarchOrder): Plan {
    const plannedTargets = this.planByTroopOf(memberId).get(troop)?.targets ?? [];
    return { targets: [...plannedTargets, ...targets], strategy };
  }

  targetsOf(memberId: string): number[] {
    const targets = [...this.planByTroopOf(memberId).values()].flatMap((plan) => plan.targets);
    return [...new Set(targets)].sort((a, b) => a - b);
  }

  targetTroopsOn(memberId: string, square: number): Troop[] {
    const planByTroop = this.planByTroopOf(memberId);
    return highestTroopFirst.filter((troop) => planByTroop.get(troop)?.targets.includes(square));
  }

  openTargetsOf(memberId: string): number[] {
    return this.targetsOf(memberId).filter((square) => !this.isHeldBy(memberId, square));
  }

  heldTargetsOf(memberId: string): number[] {
    return this.targetsOf(memberId).filter((square) => this.isHeldBy(memberId, square));
  }

  protectedPlacesOf(memberId: string, kind: ProtectedPlaceKind): number[] {
    if (!this.prioritiesOf(memberId).protect.includes(kind)) return [];
    const placesByKind: Record<ProtectedPlaceKind, () => number[]> = {
      home: () => [this.realmOf(memberId).home],
      forts: () => this.fortsOf(memberId),
    };
    return placesByKind[kind]();
  }

  heldPostsOf(memberId: string): number[] {
    const protectedPlaces = protectedPlaceKinds.flatMap((kind) => this.protectedPlacesOf(memberId, kind));
    return [...this.heldTargetsOf(memberId), ...protectedPlaces.filter((square) => this.isHeldBy(memberId, square))];
  }

  isDefending(memberId: string): boolean {
    return this.openTargetsOf(memberId).length === 0;
  }

  isStandingStill(square: number): boolean {
    const soldier = this.soldierOn(square);
    return soldier !== undefined && this.stillSoldierIds.has(soldier.id);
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

  isHeldBy(memberId: string, square: number): boolean {
    return this.soldierOn(square)?.memberId === memberId;
  }

  isEnemyStructure(memberId: string, square: number): boolean {
    const structure = this.structureOn(square);
    return structure !== undefined && structure.memberId !== memberId;
  }

  isEnemySoldier(memberId: string, square: number): boolean {
    const soldier = this.soldierOn(square);
    return soldier !== undefined && soldier.memberId !== memberId;
  }

  isEnemySoldierWithin(memberId: string, square: number, distance: number): boolean {
    return this.board.squaresWithin(square, distance).some((nearbySquare) => this.isEnemySoldier(memberId, nearbySquare));
  }

  isEnemyOccupied(memberId: string, square: number): boolean {
    return this.isEnemySoldier(memberId, square) || this.isEnemyStructure(memberId, square);
  }

  vacantSquares(): number[] {
    return this.board.squares.filter((square) => this.isVacant(square));
  }

  territoryOwnerOf(square: number): string | undefined {
    const owner = this.soldierOn(square)?.memberId ?? this.structureOn(square)?.memberId ?? this.homeOwnerOf(square);
    if (owner) return owner;
    const neighbourOwnerIds = new Set(this.board.neighboursOf(square).flatMap((neighbour) => this.soldierOn(neighbour)?.memberId ?? []));
    return neighbourOwnerIds.size === 1 ? [...neighbourOwnerIds][0] : undefined;
  }

  territories(): Territory[] {
    const squaresByOwner = groupedBy([...this.board.squares], (square) => this.territoryOwnerOf(square));
    return this.memberIds()
      .map((memberId) => this.territoryOfSize(memberId, squaresByOwner.get(memberId)?.length ?? 0))
      .sort((a, b) => b.size - a.size || (a.memberId < b.memberId ? -1 : 1));
  }

  sharePercentOf(memberId: string): number {
    return this.territories().find((territory) => territory.memberId === memberId)?.sharePercent ?? 0;
  }

  pathDistancesTo(goal: number): readonly number[] {
    return valueOrInserted(this.pathDistancesByGoal, goal, () =>
      pathDistancesTo(this.board, goal, { speedOf: (square) => this.speedOn(square), isWall: () => false }),
    );
  }

  pathDistancesThrough(goal: number, isWall: (square: number) => boolean, slowdownOf: (square: number) => number): readonly number[] {
    return pathDistancesTo(this.board, goal, { speedOf: (square) => this.speedOn(square) / slowdownOf(square), isWall });
  }

  marchDistanceFrom(square: number, distancesToGoal: readonly number[]): number {
    if (distancesToGoal[square] === 0) return 0;
    const closestNeighbourDistance = Math.min(...this.board.neighboursOf(square).map((neighbour) => distancesToGoal[neighbour]));
    return closestNeighbourDistance + 1 / this.speedOn(square);
  }

  rememberAppliedOrder(orderId: string): void {
    this.appliedOrderIdSet.add(orderId);
  }

  keepAppliedOrdersAmong(storedOrderIds: ReadonlySet<string>): void {
    for (const orderId of this.appliedOrderIdSet) if (!storedOrderIds.has(orderId)) this.appliedOrderIdSet.delete(orderId);
  }

  settleHome(memberId: string, wantedSquare: number): void {
    if (!this.needsHome(memberId)) return;
    const home = this.board.squaresByDistanceFrom(wantedSquare).find((square) => this.isVacant(square));
    if (home === undefined) return;
    const previousHome = this.homeOf(memberId);
    if (previousHome !== undefined) this.homeOwnerBySquare.delete(previousHome);
    this.homeOwnerBySquare.set(home, memberId);
    this.realmByMember.set(memberId, { home, planByTroop: noPlans, priorities: this.prioritiesOf(memberId) });
  }

  setPriorities(memberId: string, priorities: Priorities): void {
    const realm = this.realmByMember.get(memberId);
    if (realm) this.realmByMember.set(memberId, { ...realm, priorities });
  }

  setPlan(memberId: string, troop: Troop, plan: Plan): void {
    this.changePlans(memberId, (planByTroop) => planByTroop.set(troop, plan));
  }

  hold(memberId: string, troop: Troop, strategy: Strategy): void {
    this.changePlans(memberId, (planByTroop) => {
      if (troop === "all") planByTroop.clear();
      planByTroop.set(troop, { targets: [], strategy });
    });
  }

  removePlan(memberId: string, troop: Troop): void {
    this.changePlans(memberId, (planByTroop) => planByTroop.delete(troop));
  }

  build(memberId: string, square: number, building: BuildingKind): void {
    const soldier = this.soldierOn(square);
    if (soldier?.memberId !== memberId || this.hasBuilding(square)) return;
    this.removeSoldier(square);
    if (building === "road") {
      this.roadCoinBySquare.set(square, soldier.coin);
      this.pathDistancesByGoal.clear();
    } else {
      this.structureBySquare.set(square, { memberId, coin: soldier.coin });
    }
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
    if (victim !== undefined) this.removeSoldier(victim);
  }

  moveSoldier(from: number, to: number): void {
    const soldier = this.soldierBySquare[from]!;
    this.removeSoldier(from);
    this.placeSoldier(to, soldier);
  }

  swapSoldiers(firstSquare: number, secondSquare: number): void {
    const [first, second] = [this.soldierOn(firstSquare), this.soldierOn(secondSquare)];
    this.placeSoldier(firstSquare, second);
    this.placeSoldier(secondSquare, first);
  }

  removeSoldier(square: number): void {
    this.placeSoldier(square, undefined);
  }

  removeStructure(square: number): void {
    this.structureBySquare.delete(square);
  }

  setStillSoldiers(soldierIds: Iterable<string>): void {
    this.stillSoldierIds = new Set(soldierIds);
  }

  declareWinnerIfAny(atMs: number): void {
    if (this.winnerOrUndefined) return;
    const [leader] = this.territories();
    if (leader && leader.size >= winningTerritoryShare * this.board.squareCount) this.winnerOrUndefined = { memberId: leader.memberId, atMs };
  }

  copy(): KingdomMap {
    return KingdomMap.fromSnapshot(this.board, this.gameInfo, this.toSnapshot());
  }

  toSnapshot(): KingdomSnapshot {
    return {
      realms: this.memberIds().map((memberId) => ({
        memberId,
        realm: this.realmByMember.get(memberId)!,
        recruitCount: this.recruitCountByMember.get(memberId) ?? 0,
        soldiers: this.squaresOf(memberId).map((square) => ({ square, soldier: this.soldierOn(square)!, isStill: this.isStandingStill(square) })),
      })),
      roads: this.roadSquares().map((square) => ({ square, coin: this.roadCoinOn(square)! })),
      structures: [...this.structureBySquare].map(([square, structure]) => ({ square, ...structure })),
      winner: this.winnerOrUndefined,
      appliedOrderIds: [...this.appliedOrderIdSet],
    };
  }

  static fromSnapshot(board: Board, gameInfo: KingdomGameInfo, snapshot: KingdomSnapshot): KingdomMap {
    const map = new KingdomMap(board, gameInfo);
    for (const { memberId, realm, recruitCount, soldiers } of snapshot.realms) {
      map.realmByMember.set(memberId, realm);
      map.homeOwnerBySquare.set(realm.home, memberId);
      map.recruitCountByMember.set(memberId, recruitCount);
      for (const { square, soldier, isStill } of soldiers) {
        map.placeSoldier(square, soldier);
        if (isStill) map.stillSoldierIds.add(soldier.id);
      }
    }
    for (const { square, coin } of snapshot.roads) map.roadCoinBySquare.set(square, coin);
    for (const { square, memberId, coin } of snapshot.structures) map.structureBySquare.set(square, { memberId, coin });
    map.winnerOrUndefined = snapshot.winner;
    for (const orderId of snapshot.appliedOrderIds) map.appliedOrderIdSet.add(orderId);
    return map;
  }

  private changePlans(memberId: string, change: (planByTroop: Map<Troop, Plan>) => void): void {
    const realm = this.realmByMember.get(memberId);
    if (!realm) return;
    const planByTroop = new Map(realm.planByTroop);
    change(planByTroop);
    this.realmByMember.set(memberId, { ...realm, planByTroop });
  }

  private territoryOfSize(memberId: string, size: number): Territory {
    return { memberId, size, sharePercent: Math.floor((100 * size) / this.board.squareCount) };
  }

  private hasBuilding(square: number): boolean {
    return this.roadCoinBySquare.has(square) || this.structureBySquare.has(square);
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

  private objectiveDistanceOf(memberId: string): DistanceOf {
    const openTargets = this.openTargetsOf(memberId);
    const { home } = this.realmOf(memberId);
    if (openTargets.length === 0) return (square) => this.board.manhattanDistance(square, home);
    return (square) => Math.min(...openTargets.map((target) => this.board.manhattanDistance(square, target)));
  }

  private placeSoldier(square: number, soldier: Soldier | undefined): void {
    const previous = this.soldierBySquare[square];
    if (previous) this.ownSquares(previous.memberId).delete(square);
    this.soldierBySquare[square] = soldier;
    if (soldier) this.ownSquares(soldier.memberId).add(square);
  }

  private isVacant(square: number): boolean {
    return this.soldierOn(square) === undefined && this.homeOwnerOf(square) === undefined && !this.structureBySquare.has(square);
  }

  private rankOn(square: number): number {
    return coinRankOf(this.soldierOn(square)!.coin);
  }

  private spawnSquareOf(memberId: string): number | undefined {
    const { home } = this.realmOf(memberId);
    const reached = new Set([home]);
    const queue = [home];
    for (let head = 0; head < queue.length; head++) {
      const square = queue[head];
      if (this.soldierOn(square) === undefined && !this.isEnemyStructure(memberId, square)) return square;
      for (const neighbour of this.board.neighboursOf(square)) {
        const isPassable = !this.isEnemyOccupied(memberId, neighbour);
        if (isPassable && !reached.has(neighbour)) {
          reached.add(neighbour);
          queue.push(neighbour);
        }
      }
    }
    return undefined;
  }

  private fuse(memberId: string): boolean {
    const squaresByCoin = groupedBy([...this.ownSquares(memberId)], (square) => this.soldierOn(square)!.coin);
    const fusedCoin = coinKinds.slice(0, -1).find((coin) => (squaresByCoin.get(coin)?.length ?? 0) >= soldiersPerFusion);
    if (!fusedCoin) return false;
    const rearmostOfKind = squaresByCoin.get(fusedCoin)!.sort(rearmostFirst(this.objectiveDistanceOf(memberId)));
    const [foremost, ...rest] = rearmostOfKind.slice(0, soldiersPerFusion).reverse();
    for (const square of rest) this.removeSoldier(square);
    this.placeSoldier(foremost, { ...this.soldierBySquare[foremost]!, coin: coinKinds[coinRankOf(fusedCoin) + 1] });
    return true;
  }
}

export interface KingdomSnapshot {
  realms: {
    memberId: string;
    realm: Realm;
    recruitCount: number;
    soldiers: { square: number; soldier: Soldier; isStill: boolean }[];
  }[];
  roads: { square: number; coin: CoinKind }[];
  structures: { square: number; memberId: string; coin: CoinKind }[];
  winner: Winner | undefined;
  appliedOrderIds: string[];
}

