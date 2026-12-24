import { defaultStrategy, tickMs, type CoinKind, type Strategy } from "../../rules/rules";
import { boardOf, type BoardPoint } from "./Board";
import { HourMarch } from "./HourMarch";
import { KingdomMap, type KingdomGameInfo, type KingdomSnapshot, type Plan, type PlanAudience } from "./KingdomMap";

interface SoldierSetup {
  at: BoardPoint;
  coin?: CoinKind;
  isStill?: boolean;
}

export interface ArmySetup {
  memberId: string;
  home: BoardPoint;
  soldiers?: readonly SoldierSetup[];
  targets?: readonly BoardPoint[];
  strategy?: Partial<Strategy>;
  planByCoin?: Partial<Record<CoinKind, { targets: readonly BoardPoint[]; strategy?: Partial<Strategy> }>>;
}

export interface WorldSetup {
  roads?: readonly { at: BoardPoint; coin: CoinKind }[];
  structures?: readonly { at: BoardPoint; memberId: string; coin: CoinKind }[];
}

export interface KingdomScenario {
  name: string;
  armies: readonly ArmySetup[];
  world?: WorldSetup;
}

export const scenarioBoardSide = 16;
export const scenarioStartMs = Date.parse("2026-01-01T00:00:00Z");
const scenarioGameInfo: KingdomGameInfo = { game: 1, season: "spring", startsAtMs: scenarioStartMs };
export const scenarioBoard = boardOf(scenarioBoardSide, scenarioGameInfo.game);

function squareOf(point: BoardPoint): number {
  return scenarioBoard.squareAt(point);
}

function planOf(targets: readonly BoardPoint[], strategy: Partial<Strategy> = {}): Plan {
  return { targets: targets.map(squareOf), strategy: { ...defaultStrategy, ...strategy } };
}

function planByAudienceOf(army: ArmySetup): Map<PlanAudience, Plan> {
  const planByAudience = new Map<PlanAudience, Plan>();
  if (army.targets) planByAudience.set("all", planOf(army.targets, army.strategy));
  for (const [coin, plan] of Object.entries(army.planByCoin ?? {})) planByAudience.set(coin as CoinKind, planOf(plan.targets, plan.strategy));
  return planByAudience;
}

function realmSnapshotOf(army: ArmySetup): KingdomSnapshot["realms"][number] {
  const soldiers = (army.soldiers ?? []).map((soldier, index) => ({
    square: squareOf(soldier.at),
    soldier: { id: `${army.memberId}:${index + 1}`, memberId: army.memberId, coin: soldier.coin ?? "copper" },
    isStill: soldier.isStill ?? false,
  }));
  return { memberId: army.memberId, realm: { home: squareOf(army.home), planByAudience: planByAudienceOf(army) }, recruitCount: soldiers.length, soldiers };
}

export function scenarioMapOf({ armies, world = {} }: Pick<KingdomScenario, "armies" | "world">): KingdomMap {
  return KingdomMap.fromSnapshot(scenarioBoard, scenarioGameInfo, {
    realms: armies.map(realmSnapshotOf),
    roads: (world.roads ?? []).map((road) => ({ square: squareOf(road.at), coin: road.coin })),
    structures: (world.structures ?? []).map((structure) => ({ square: squareOf(structure.at), memberId: structure.memberId, coin: structure.coin })),
    winner: undefined,
    appliedOrderIds: [],
  });
}

const firstScenarioHour = scenarioStartMs / tickMs + 1;

export function marchScenarioHours(map: KingdomMap, hours: number, startHour = firstScenarioHour): void {
  for (let hour = startHour; hour < startHour + hours; hour++) {
    new HourMarch(map, hour).run();
    map.declareWinnerIfAny(hour * tickMs);
  }
}

export function scenarioWithMemberIds(scenario: KingdomScenario, memberIds: readonly string[]): KingdomScenario {
  const memberIdOf = (index: number) => memberIds[index] ?? `member-${index}`;
  const memberIdByPlaceholder = new Map(scenario.armies.map((army, index) => [army.memberId, memberIdOf(index)]));
  return {
    ...scenario,
    armies: scenario.armies.map((army) => ({ ...army, memberId: memberIdByPlaceholder.get(army.memberId)! })),
    world: {
      ...scenario.world,
      structures: scenario.world?.structures?.map((structure) => ({ ...structure, memberId: memberIdByPlaceholder.get(structure.memberId)! })),
    },
  };
}

const scenarioHome = { x: 8, y: 8 };
const enemyHome = { x: 15, y: 15 };
const dispersedSoldiers: SoldierSetup[] = [{ at: { x: 1, y: 1 } }, { at: { x: 14, y: 2 } }, { at: { x: 3, y: 13 } }];
const soldiersNearHome: SoldierSetup[] = [{ at: { x: 6, y: 8 } }, { at: { x: 10, y: 8 } }, { at: { x: 8, y: 6 } }];

function oneArmy(soldiers: readonly SoldierSetup[], targets: readonly BoardPoint[], strategy: Partial<Strategy> = {}): ArmySetup[] {
  return [{ memberId: "first", home: scenarioHome, soldiers, targets, strategy }];
}

export const kingdomScenarios: readonly KingdomScenario[] = [
  { name: "1 soldier, 1 mark", armies: oneArmy([{ at: { x: 2, y: 2 } }], [{ x: 5, y: 2 }]) },
  { name: "3 dispersed soldiers, no mark", armies: oneArmy(dispersedSoldiers, []) },
  { name: "3 dispersed soldiers, 1 mark", armies: oneArmy(dispersedSoldiers, [{ x: 8, y: 4 }]) },
  {
    name: "3 dispersed soldiers, 2 dispersed marks",
    armies: oneArmy(dispersedSoldiers, [{ x: 2, y: 4 }, { x: 12, y: 4 }], { goal: "spread" }),
  },
  {
    name: "3 dispersed soldiers, 3 dispersed marks",
    armies: oneArmy(dispersedSoldiers, [{ x: 2, y: 4 }, { x: 12, y: 4 }, { x: 4, y: 11 }], { goal: "spread" }),
  },
  {
    name: "Near home, 2 marks on opposite sides (one close, one far)",
    armies: oneArmy(soldiersNearHome, [{ x: 4, y: 8 }, { x: 15, y: 8 }], { goal: "spread" }),
  },
  {
    name: "Near home, 2 far marks in one direction, 1 close in another",
    armies: oneArmy(soldiersNearHome, [{ x: 15, y: 6 }, { x: 15, y: 10 }, { x: 5, y: 8 }], { goal: "spread" }),
  },
  {
    name: "Near home, 1 far mark in one direction, 2 close in another",
    armies: oneArmy(soldiersNearHome, [{ x: 15, y: 8 }, { x: 5, y: 7 }, { x: 5, y: 9 }], { goal: "spread" }),
  },
  {
    name: "Copper road and a fort",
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
