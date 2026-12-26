import { coinRankOf, defaultStrategy, tickMs, type CoinKind, type Strategy } from "../../rules/rules";
import { kingdomBoard, type BoardPoint } from "./Board";
import { marchHour } from "./kingdomHours";
import { KingdomMap, type KingdomGameInfo, type KingdomSnapshot, type Plan } from "./KingdomMap";

interface SoldierSetup {
  at: BoardPoint;
  coin?: CoinKind;
  isStill?: boolean;
}

export interface ArmySetup<MemberId extends string = string> {
  memberId: MemberId;
  home: BoardPoint;
  soldiers?: readonly SoldierSetup[];
  targets?: readonly BoardPoint[];
  strategy?: Partial<Strategy>;
  planByCoin?: Partial<Record<CoinKind, { targets: readonly BoardPoint[]; strategy?: Partial<Strategy> }>>;
}

export interface WorldSetup<MemberId extends string = string> {
  roads?: readonly { at: BoardPoint; coin: CoinKind }[];
  structures?: readonly { at: BoardPoint; memberId: MemberId; coin: CoinKind }[];
}

export type KingdomScenarioName =
  | "oneSoldierOneMark"
  | "dispersedNoMark"
  | "dispersedOneMark"
  | "dispersedTwoMarks"
  | "dispersedThreeMarks"
  | "nearHomeOppositeMarks"
  | "nearHomeTwoFarOneClose"
  | "nearHomeOneFarTwoClose"
  | "roadAndFort";

export interface ScenarioSetup<MemberId extends string = string> {
  armies: readonly ArmySetup<MemberId>[];
  world?: WorldSetup<MemberId>;
}

export const sandboxArmyIds = ["first", "second", "third", "fourth"] as const;
export type SandboxArmyId = (typeof sandboxArmyIds)[number];

export interface KingdomScenario extends ScenarioSetup<SandboxArmyId> {
  name: KingdomScenarioName;
}

export const scenarioStartMs = Date.parse("2026-01-01T00:00:00Z");
const scenarioGameInfo: KingdomGameInfo = { game: 1, season: "spring", startsAtMs: scenarioStartMs };

function squareOf(point: BoardPoint): number {
  return kingdomBoard.squareAt(point);
}

function planOf(targets: readonly BoardPoint[], strategy: Partial<Strategy> = {}): Plan {
  return { targets: targets.map(squareOf), strategy: { ...defaultStrategy, ...strategy } };
}

function highestCoinOf(soldiers: readonly SoldierSetup[] = []): CoinKind {
  return soldiers.map(({ coin = "copper" }) => coin).reduce<CoinKind>((highest, coin) => (coinRankOf(coin) > coinRankOf(highest) ? coin : highest), "copper");
}

function planByCoinOf(army: ArmySetup): Map<CoinKind, Plan> {
  const planByCoin = new Map<CoinKind, Plan>();
  if (army.targets) planByCoin.set(highestCoinOf(army.soldiers), planOf(army.targets, army.strategy));
  for (const [coin, plan] of Object.entries(army.planByCoin ?? {})) planByCoin.set(coin as CoinKind, planOf(plan.targets, plan.strategy));
  return planByCoin;
}

function realmSnapshotOf(army: ArmySetup): KingdomSnapshot["realms"][number] {
  const soldiers = (army.soldiers ?? []).map((soldier, index) => ({
    square: squareOf(soldier.at),
    soldier: { id: `${army.memberId}:${index + 1}`, memberId: army.memberId, coin: soldier.coin ?? "copper" },
    isStill: soldier.isStill ?? false,
  }));
  return { memberId: army.memberId, realm: { home: squareOf(army.home), planByCoin: planByCoinOf(army) }, recruitCount: soldiers.length, soldiers };
}

export function scenarioMapOf({ armies, world = {} }: ScenarioSetup): KingdomMap {
  return KingdomMap.fromSnapshot(kingdomBoard, scenarioGameInfo, {
    realms: armies.map(realmSnapshotOf),
    roads: (world.roads ?? []).map((road) => ({ square: squareOf(road.at), coin: road.coin })),
    structures: (world.structures ?? []).map((structure) => ({ square: squareOf(structure.at), memberId: structure.memberId, coin: structure.coin })),
    winner: undefined,
    appliedOrderIds: [],
  });
}

const firstScenarioHour = scenarioStartMs / tickMs + 1;

export function marchScenarioHours(map: KingdomMap, hours: number, startHour = firstScenarioHour): void {
  for (let hour = startHour; hour < startHour + hours; hour++) marchHour(map, hour);
}

const scenarioHome = { x: 8, y: 8 };
const enemyHome = { x: 15, y: 15 };
const dispersedSoldiers: SoldierSetup[] = [{ at: { x: 1, y: 1 } }, { at: { x: 14, y: 2 } }, { at: { x: 3, y: 13 } }];
const soldiersNearHome: SoldierSetup[] = [{ at: { x: 6, y: 8 } }, { at: { x: 10, y: 8 } }, { at: { x: 8, y: 6 } }];

function oneArmy(soldiers: readonly SoldierSetup[], targets: readonly BoardPoint[]): ArmySetup<SandboxArmyId>[] {
  return [{ memberId: "first", home: scenarioHome, soldiers, targets }];
}

export const kingdomScenarios: readonly KingdomScenario[] = [
  { name: "oneSoldierOneMark", armies: oneArmy([{ at: { x: 2, y: 2 } }], [{ x: 5, y: 2 }]) },
  { name: "dispersedNoMark", armies: oneArmy(dispersedSoldiers, []) },
  { name: "dispersedOneMark", armies: oneArmy(dispersedSoldiers, [{ x: 8, y: 4 }]) },
  {
    name: "dispersedTwoMarks",
    armies: oneArmy(dispersedSoldiers, [{ x: 2, y: 4 }, { x: 12, y: 4 }]),
  },
  {
    name: "dispersedThreeMarks",
    armies: oneArmy(dispersedSoldiers, [{ x: 2, y: 4 }, { x: 12, y: 4 }, { x: 4, y: 11 }]),
  },
  {
    name: "nearHomeOppositeMarks",
    armies: oneArmy(soldiersNearHome, [{ x: 4, y: 8 }, { x: 15, y: 8 }]),
  },
  {
    name: "nearHomeTwoFarOneClose",
    armies: oneArmy(soldiersNearHome, [{ x: 15, y: 6 }, { x: 15, y: 10 }, { x: 5, y: 8 }]),
  },
  {
    name: "nearHomeOneFarTwoClose",
    armies: oneArmy(soldiersNearHome, [{ x: 15, y: 8 }, { x: 5, y: 7 }, { x: 5, y: 9 }]),
  },
  {
    name: "roadAndFort",
    armies: [
      { memberId: "first", home: { x: 0, y: 8 }, soldiers: [{ at: { x: 0, y: 8 }, coin: "silver" }], targets: [{ x: 12, y: 8 }] },
      { memberId: "second", home: enemyHome, soldiers: [{ at: { x: 12, y: 8 } }] },
    ],
    world: {
      roads: Array.from({ length: 10 }, (_, x) => ({ at: { x, y: 8 }, coin: "copper" as const })),
      structures: [{ at: { x: 12, y: 8 }, memberId: "second", coin: "bronze" }],
    },
  },
];
