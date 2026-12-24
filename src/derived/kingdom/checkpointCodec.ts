import {
  coinKinds,
  coinRankOf,
  contactKinds,
  garrisonSizes,
  goalKinds,
  type Strategy,
} from "../../rules/rules";
import type { Board } from "./Board";
import { KingdomMap, type KingdomGameInfo, type KingdomSnapshot, type Plan, type PlanAudience, type Winner } from "./KingdomMap";

export interface CheckpointRowContent {
  memberId?: string;
  state: string;
}

type EncodedPlan = [audience: PlanAudience, targets: readonly number[], goal: number, contact: number, garrison: number];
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
  soldiers: EncodedSoldier[];
}

function encodedPlan(audience: PlanAudience, { targets, strategy }: Plan): EncodedPlan {
  return [audience, targets, goalKinds.indexOf(strategy.goal), contactKinds.indexOf(strategy.contact), garrisonSizes.indexOf(strategy.garrison)];
}

function decodedPlan([audience, targets, goal, contact, garrison]: EncodedPlan): [PlanAudience, Plan] {
  const strategy: Strategy = { goal: goalKinds[goal], contact: contactKinds[contact], garrison: garrisonSizes[garrison] };
  return [audience, { targets, strategy }];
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
      plans: [...realm.planByAudience].map(([audience, plan]) => encodedPlan(audience, plan)),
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
          realm: { home: realm.home, planByAudience: new Map(realm.plans.map(decodedPlan)) },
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
