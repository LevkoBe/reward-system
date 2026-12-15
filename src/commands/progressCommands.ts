import type { Achievement } from "../data/data";
import { achievementBonusOf, ledgerAmountOf, type OwedEntry } from "../derived/derived";
import { now, type WriterOf } from "./writers";

export interface LedgerTables {
  ledger: Pick<WriterOf<"ledger">, "insert">;
}

export function settle(
  tables: LedgerTables,
  owed: readonly OwedEntry[],
  at = now(),
): void {
  for (const entry of owed) tables.ledger.insert({ ...entry, at });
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
    ...ledgerAmountOf(achievementBonusOf(achievement, grantedLevel + 1)),
    achievementId: achievement.id,
    level: grantedLevel + 1,
    note: achievement.name,
    at,
  });
}
