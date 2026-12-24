import { randomItem } from "@levkobe/c7one-dev";
import type { KingdomMap } from "../derived/derived";
import type { ForcedEventKind } from "../rules/rules";
import { now, type WriterOf } from "./writers";

export interface KingdomTables {
  campaigns: Pick<WriterOf<"campaigns">, "insert">;
}

export function planCampaign(
  tables: KingdomTables,
  map: KingdomMap,
  memberId: string,
  targets: readonly number[],
  at = now(),
): boolean {
  if (map.needsHome(memberId)) return false;
  tables.campaigns.insert({ memberId, kind: "plan", squares: [...targets], at });
  return true;
}

export function addTargets(
  tables: KingdomTables,
  map: KingdomMap,
  memberId: string,
  newTargets: readonly number[],
  at = now(),
): boolean {
  const targets = new Set([...map.targetsOf(memberId), ...newTargets]);
  return planCampaign(tables, map, memberId, [...targets], at);
}

export function forceEvent(tables: KingdomTables, memberId: string, kind: ForcedEventKind, at = now()): void {
  tables.campaigns.insert({ memberId, kind, squares: [], at });
}

export function settleHome(
  tables: KingdomTables,
  map: KingdomMap,
  memberId: string,
  wantedSquare?: number,
  at = now(),
): boolean {
  if (!map.needsHome(memberId)) return false;
  const vacantSquares = map.vacantSquares();
  const home = wantedSquare ?? (vacantSquares.length > 0 ? randomItem(vacantSquares) : undefined);
  if (home === undefined) return false;
  tables.campaigns.insert({ memberId, kind: "settle", squares: [home], at });
  return true;
}
