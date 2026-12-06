import type { Achievement } from "../data/data";
import type { OwedBonus } from "../derived/derived";
import { now, type WriterOf } from "./writers";

export interface LedgerTables {
  ledger: Pick<WriterOf<"ledger">, "insert">;
}

export function settle(tables: LedgerTables, owed: readonly OwedBonus[], at = now()): void {
  for (const bonus of owed) tables.ledger.insert({ ...bonus, at });
}

export function grant(
  tables: LedgerTables,
  achievement: Achievement,
  memberId: string,
  grantedLevel: number,
  at = now(),
): void {
  if (grantedLevel >= achievement.rule.levels.length) return;
  tables.ledger.insert({
    memberId,
    type: "bonus",
    amount: achievement.bonusPerLevel,
    achievementId: achievement.id,
    level: grantedLevel + 1,
    note: achievement.name,
    at,
  });
}
