import { coinRankOf, copperValueOf, defendingMultiplier, standReadyDistance, structureStrength, type ContactKind } from "../../rules/rules";
import { groupedBy } from "../rowMath";
import { foughtOut, type Fighter, type FightResult } from "./fight";
import type { DrawnPath } from "./drawnPaths";
import { marchGoalBySquareOf, type MarchGoal } from "./goals";
import { hashedUnit } from "./hashedUnit";
import type { KingdomMap, Soldier } from "./KingdomMap";
import { detourSlowdownOn } from "./pathDistances";
import { valueOrInserted } from "./valueOrInserted";

interface Intent {
  soldierId: string;
  from: number;
  to: number;
}

const attackSalt = 1;
const arrivalSalt = 2;

export class HourMarch {
  private readonly goalBySoldierId = new Map<string, MarchGoal>();
  private readonly actedSoldierIds = new Set<string>();
  private readonly foughtSoldierIds = new Set<string>();
  private readonly pathDistancesByDetourKey = new Map<string, readonly number[]>();
  private readonly heldPostsByMember = new Map<string, ReadonlySet<number>>();

  constructor(
    private readonly map: KingdomMap,
    private readonly hourIndex: number,
  ) {}

  run(): boolean {
    this.assignGoals();
    for (let round = 0; this.resolveRound(round); round++);
    this.rememberStillSoldiers();
    return this.actedSoldierIds.size > 0;
  }

  private assignGoals(): void {
    for (const memberId of this.map.memberIds()) {
      const goalBySquare = marchGoalBySquareOf(this.map, memberId, (contact, goal, path) => this.pathDistancesOf(memberId, contact, goal, path));
      for (const [square, goal] of goalBySquare) this.goalBySoldierId.set(this.map.soldierOn(square)!.id, goal);
    }
  }

  private pathDistancesOf(memberId: string, contact: ContactKind | undefined, goal: number, path?: DrawnPath): readonly number[] {
    const heldPosts = this.heldPostsOf(memberId);
    const avoidsEnemies = contact === "goAround";
    if (!avoidsEnemies && !path && heldPosts.size === 0) return this.map.pathDistancesTo(goal);
    const detourSlowdown = detourSlowdownOn(this.map.board);
    const isSlow = (square: number) => (path ? !path.walkSquares.has(square) : heldPosts.has(square));
    const key = `${memberId}:${goal}:${avoidsEnemies}:${path ? [...path.walkSquares].join(",") : ""}`;
    return valueOrInserted(this.pathDistancesByDetourKey, key, () =>
      this.map.pathDistancesThrough(
        goal,
        (square) => square !== goal && avoidsEnemies && this.map.isEnemyOccupied(memberId, square),
        (square) => (isSlow(square) ? detourSlowdown : 1),
      ),
    );
  }

  private heldPostsOf(memberId: string): ReadonlySet<number> {
    return valueOrInserted(this.heldPostsByMember, memberId, () => new Set(this.map.heldPostsOf(memberId)));
  }

  private resolveRound(round: number): boolean {
    const movers = this.moverSquaresIn(round);
    if (movers.length === 0) return false;
    const moverSet = new Set(movers);
    const intents = movers.flatMap((from) => {
      const to = this.nextSquareOf(from, moverSet);
      return to === undefined ? [] : [{ soldierId: this.map.soldierOn(from)!.id, from, to }];
    });
    this.resolveAttacks(intents, round);
    this.resolveArrivals(intents, round);
    return true;
  }

  private moverSquaresIn(round: number): number[] {
    return this.map.allSoldierSquares().filter((square) => {
      const soldier = this.map.soldierOn(square)!;
      if (this.foughtSoldierIds.has(soldier.id)) return false;
      if (round > 0 && this.map.speedOn(square) <= round) return false;
      const distances = this.goalBySoldierId.get(soldier.id)?.distances;
      const hasWayToGo = distances !== undefined && distances[square] > 0 && distances[square] !== Infinity;
      return hasWayToGo && !this.isStandingReady(soldier, square);
    });
  }

  private isStandingReady(soldier: Soldier, square: number): boolean {
    return this.map.planFor(soldier)?.strategy.contact === "standReady" && this.map.isEnemySoldierWithin(soldier.memberId, square, standReadyDistance);
  }

  private nextSquareOf(from: number, moverSet: ReadonlySet<number>): number | undefined {
    const soldier = this.map.soldierOn(from)!;
    const { square: goalSquare, staysBeside, distances } = this.goalBySoldierId.get(soldier.id)!;
    const { memberId } = soldier;
    const distanceFromHere = this.map.marchDistanceFrom(from, distances);
    const closerSquares = this.map.board
      .neighboursOf(from)
      .filter((neighbour) => distances[neighbour] < distanceFromHere)
      .sort((a, b) => distances[a] - distances[b] || a - b);
    const walkableSquares = closerSquares.filter((square) => !staysBeside || square !== goalSquare);
    const freeSquare = walkableSquares.find((square) => this.isEnterable(memberId, square));
    if (freeSquare !== undefined) return freeSquare;
    const passableComradeSquare = walkableSquares.find(
      (square) => this.map.isHeldBy(memberId, square) && (moverSet.has(square) || (!staysBeside && this.isGivingWay(square, from))),
    );
    if (passableComradeSquare !== undefined) return passableComradeSquare;
    if (this.map.planFor(soldier)?.strategy.contact !== "attack") return undefined;
    return closerSquares.find((square) => this.map.isEnemyOccupied(memberId, square));
  }

  private isEnterable(memberId: string, square: number): boolean {
    return this.map.soldierOn(square) === undefined && !this.map.isEnemyStructure(memberId, square);
  }

  private resolveAttacks(intents: readonly Intent[], round: number): void {
    const attacks = intents.filter(({ from, to }) => this.map.isEnemyOccupied(this.map.soldierOn(from)!.memberId, to));
    const targetByFrom = new Map(intents.map((intent) => [intent.from, intent.to]));
    for (const [to, attacksOnSquare] of this.groupedByTarget(attacks)) {
      for (const intent of this.inHashedOrder(attacksOnSquare, round, attackSalt)) {
        if (this.canStillMove(intent)) this.attack(intent.from, to, round, targetByFrom.get(to) === intent.from);
      }
    }
  }

  private attack(from: number, to: number, round: number, isSwap: boolean): void {
    const attacker = this.map.soldierOn(from)!;
    const { memberId } = attacker;
    if (this.map.isEnemyOccupied(memberId, to)) {
      this.markFought(attacker);
      if (this.map.isEnemyStructure(memberId, to)) this.fightStructure(from, to, round);
      else this.fightSoldier(from, to, round, isSwap);
    }
    if (this.map.soldierOn(from) !== attacker || !this.isEnterable(memberId, to)) return;
    this.map.moveSoldier(from, to);
    this.actedSoldierIds.add(attacker.id);
  }

  private fightFrom(from: number, opponent: Fighter, round: number, to: number): FightResult {
    const result = foughtOut(this.fighterOn(from), opponent, this.seedOf(round, from, to));
    if (result.isFirstDead) this.map.removeSoldier(from);
    return result;
  }

  private fightStructure(from: number, to: number, round: number): void {
    const structure = this.map.structureOn(to)!;
    const defender: Fighter = { id: `structure:${to}`, strength: copperValueOf(structure.coin) * structureStrength };
    if (this.fightFrom(from, defender, round, to).isSecondDead) this.map.removeStructure(to);
  }

  private fightSoldier(from: number, to: number, round: number, isSwap: boolean): void {
    this.markFought(this.map.soldierOn(to)!);
    const { isFirstDead, isSecondDead } = this.fightFrom(from, this.fighterOn(to), round, to);
    if (isSecondDead) this.map.removeSoldier(to);
    if (isSwap && isFirstDead && !isSecondDead) this.map.moveSoldier(to, from);
  }

  private resolveArrivals(intents: readonly Intent[], round: number): void {
    let pending = intents.filter((intent) => this.canStillMove(intent));
    for (;;) {
      const ready = pending.filter(({ from, to }) => this.isEnterable(this.map.soldierOn(from)!.memberId, to));
      if (ready.length === 0) break;
      for (const [to, arrivals] of this.groupedByTarget(ready)) this.settleArrivals(to, arrivals, round);
      const settled = new Set(ready);
      pending = pending.filter((intent) => !settled.has(intent) && this.canStillMove(intent));
    }
    this.resolveSwaps(pending);
  }

  private resolveSwaps(intents: readonly Intent[]): void {
    const intentByFrom = new Map(intents.map((intent) => [intent.from, intent]));
    for (const intent of intents) {
      const { from, to } = intent;
      if (!this.canStillMove(intent) || !this.map.isHeldBy(this.map.soldierOn(from)!.memberId, to)) continue;
      const comradeIntent = intentByFrom.get(to);
      const isHeadOn = comradeIntent?.to === from && this.canStillMove(comradeIntent);
      if (isHeadOn || (!this.isWithoutOwnGoal(from) && this.isGivingWay(to, from))) this.swapComrades(from, to);
    }
  }

  private swapComrades(firstSquare: number, secondSquare: number): void {
    this.map.swapSoldiers(firstSquare, secondSquare);
    for (const square of [firstSquare, secondSquare]) this.actedSoldierIds.add(this.map.soldierOn(square)!.id);
  }

  private isGivingWay(square: number, marcherSquare: number): boolean {
    const comrade = this.map.soldierOn(square)!;
    const comradeGoal = this.goalBySoldierId.get(comrade.id);
    if (comradeGoal?.square === square) return false;
    if (this.goalBySoldierId.get(this.map.soldierOn(marcherSquare)!.id)?.square === square) return true;
    if (this.isStandingReady(comrade, square)) return false;
    return this.isWithoutOwnGoal(square) || (comradeGoal !== undefined && this.isOutranked(square, marcherSquare));
  }

  private isOutranked(square: number, higherSquare: number): boolean {
    const soldier = this.map.soldierOn(square)!;
    const isRankFollowed = this.map.prioritiesOf(soldier.memberId).higherCoinFirst;
    return isRankFollowed && coinRankOf(this.map.soldierOn(higherSquare)!.coin) > coinRankOf(soldier.coin);
  }

  private isWithoutOwnGoal(square: number): boolean {
    const { id, memberId } = this.map.soldierOn(square)!;
    const goal = this.goalBySoldierId.get(id);
    return goal ? goal.staysBeside : !this.heldPostsOf(memberId).has(square);
  }

  private canStillMove({ soldierId, from }: Intent): boolean {
    return this.map.soldierOn(from)?.id === soldierId && !this.foughtSoldierIds.has(soldierId);
  }

  private settleArrivals(to: number, arrivals: readonly Intent[], round: number): void {
    let holder: number | undefined;
    for (const intent of this.higherRanksFirstWithinArmies(this.inHashedOrder(arrivals, round, arrivalSalt))) {
      if (!this.canStillMove(intent)) continue;
      const { from } = intent;
      if (holder === undefined) {
        holder = from;
        continue;
      }
      if (this.map.soldierOn(holder)!.memberId === this.map.soldierOn(from)!.memberId) continue;
      holder = this.fightForSquare(holder, from, to, round);
    }
    if (holder === undefined) return;
    const soldier = this.map.soldierOn(holder)!;
    this.map.moveSoldier(holder, to);
    this.actedSoldierIds.add(soldier.id);
  }

  private fightForSquare(holder: number, challenger: number, to: number, round: number): number | undefined {
    this.markFought(this.map.soldierOn(holder)!);
    this.markFought(this.map.soldierOn(challenger)!);
    const { isFirstDead, isSecondDead } = this.fightFrom(holder, this.fighterOn(challenger), round, to);
    if (isSecondDead) this.map.removeSoldier(challenger);
    if (!isFirstDead) return holder;
    return isSecondDead ? undefined : challenger;
  }

  private markFought(soldier: Soldier): void {
    this.foughtSoldierIds.add(soldier.id);
    this.actedSoldierIds.add(soldier.id);
  }

  private fighterOn(square: number): Fighter {
    const soldier = this.map.soldierOn(square)!;
    const stillMultiplier = this.map.isStandingStill(square) ? defendingMultiplier : 1;
    return { id: soldier.id, strength: copperValueOf(soldier.coin) * stillMultiplier };
  }

  private seedOf(round: number, from: number, to: number): number[] {
    return [this.map.gameInfo.game, this.hourIndex, round, from, to];
  }

  private groupedByTarget(intents: readonly Intent[]): [number, Intent[]][] {
    return [...groupedBy([...intents], (intent) => intent.to)].sort(([a], [b]) => a - b);
  }

  private inHashedOrder(intents: readonly Intent[], round: number, salt: number): Intent[] {
    const rollByIntent = new Map(intents.map((intent) => [intent, hashedUnit([...this.seedOf(round, intent.from, intent.to), salt])]));
    return [...intents].sort((a, b) => rollByIntent.get(a)! - rollByIntent.get(b)! || a.from - b.from);
  }

  private higherRanksFirstWithinArmies(arrivals: readonly Intent[]): Intent[] {
    const memberOf = ({ from }: Intent) => this.map.soldierOn(from)?.memberId;
    const arrivalsByMember = groupedBy(arrivals, memberOf);
    for (const armyArrivals of arrivalsByMember.values())
      armyArrivals.sort((a, b) => Number(this.isOutranked(a.from, b.from)) - Number(this.isOutranked(b.from, a.from)));
    return arrivals.flatMap((arrival) => arrivalsByMember.get(memberOf(arrival)!)?.shift() ?? []);
  }

  private rememberStillSoldiers(): void {
    const soldierIds = this.map.allSoldierSquares().map((square) => this.map.soldierOn(square)!.id);
    this.map.setStillSoldiers(soldierIds.filter((soldierId) => !this.actedSoldierIds.has(soldierId)));
  }
}
