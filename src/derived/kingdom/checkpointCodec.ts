import {
  coinKinds,
  coinRankOf,
  troopKinds,
  type Priorities,
  type Strategy,
  type Troop,
} from "../../rules/rules";
import type { Board } from "./Board";
import { KingdomMap, type KingdomGameInfo, type KingdomSnapshot, type Plan, type Winner } from "./KingdomMap";
import { validPriorities, validStrategy } from "./validStrategy";

export interface CheckpointRowContent {
  memberId?: string;
  state: string;
}

type EncodedPlan = [troop: Troop, targets: readonly number[], strategy: Strategy];
type EncodedSoldier = [square: number, coin: number, recruitNumber: number, isStill: 0 | 1];

interface EncodedWorld {
  roads: [square: number, coin: number][];
  structures: [square: number, memberId: string, coin: number][];
  winner?: Winner;
  appliedOrderIds: string[];
}

interface EncodedRealm {
  home: number;
  recruitCount: number;
  plans: EncodedPlan[];
  priorities?: Priorities;
  soldiers: EncodedSoldier[];
}

function encodedPlan(troop: Troop, { targets, strategy }: Plan): EncodedPlan {
  return [troop, targets, strategy];
}

function decodedPlans(plans: readonly EncodedPlan[]): [Troop, Plan][] {
  return plans
    .filter(([troop]) => troopKinds.includes(troop))
    .map(([troop, targets, strategy]) => [troop, { targets, strategy: validStrategy(strategy) }]);
}

function recruitNumberOf(soldierId: string): number {
  return Number(soldierId.slice(soldierId.lastIndexOf(":") + 1));
}

export function checkpointRowsOf(map: KingdomMap): CheckpointRowContent[] {
  const snapshot = map.toSnapshot();
  const world: EncodedWorld = {
    roads: snapshot.roads.map(({ square, coin }) => [square, coinRankOf(coin)]),
    structures: snapshot.structures.map(({ square, memberId, coin }) => [square, memberId, coinRankOf(coin)]),
    winner: snapshot.winner,
    appliedOrderIds: snapshot.appliedOrderIds,
  };
  const realmRows = snapshot.realms.map(({ memberId, realm, recruitCount, soldiers }) => {
    const encoded: EncodedRealm = {
      home: realm.home,
      recruitCount,
      plans: [...realm.planByTroop].map(([troop, plan]) => encodedPlan(troop, plan)),
      priorities: realm.priorities,
      soldiers: soldiers.map(({ square, soldier, isStill }) => [square, coinRankOf(soldier.coin), recruitNumberOf(soldier.id), isStill ? 1 : 0]),
    };
    return { memberId, state: JSON.stringify(encoded) };
  });
  return [{ state: JSON.stringify(world) }, ...realmRows];
}

export function mapFromCheckpointRows(board: Board, gameInfo: KingdomGameInfo, rows: readonly CheckpointRowContent[]): KingdomMap {
  const worldRow = rows.find((row) => row.memberId === undefined);
  const world: EncodedWorld = worldRow ? JSON.parse(worldRow.state) : { roads: [], structures: [], appliedOrderIds: [] };
  const snapshot: KingdomSnapshot = {
    realms: rows.flatMap(({ memberId, state }) => {
      if (memberId === undefined) return [];
      const realm: EncodedRealm = JSON.parse(state);
      return [
        {
          memberId,
          realm: { home: realm.home, planByTroop: new Map(decodedPlans(realm.plans)), priorities: validPriorities(realm.priorities) },
          recruitCount: realm.recruitCount,
          soldiers: realm.soldiers.map(([square, coin, recruitNumber, isStill]) => ({
            square,
            soldier: { id: `${memberId}:${recruitNumber}`, memberId, coin: coinKinds[coin] },
            isStill: isStill === 1,
          })),
        },
      ];
    }),
    roads: world.roads.map(([square, coin]) => ({ square, coin: coinKinds[coin] })),
    structures: world.structures.map(([square, memberId, coin]) => ({ square, memberId, coin: coinKinds[coin] })),
    winner: world.winner,
    appliedOrderIds: world.appliedOrderIds,
  };
  return KingdomMap.fromSnapshot(board, gameInfo, snapshot);
}
