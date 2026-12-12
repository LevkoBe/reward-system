import { defendingMultiplier } from "../../rules/rules";
import { hashedUnit, textHash } from "./hashedUnit";

interface DuelSide {
  memberId: string;
  value: number;
}

export function attackerWinChance(attacker: DuelSide, defender: DuelSide, isDefending: boolean): number {
  const defense = defender.value * (isDefending ? defendingMultiplier : 1);
  return attacker.value / (attacker.value + defense);
}

export interface DuelMoment {
  hourIndex: number;
  from: number;
  to: number;
}

export function isWonByAttacker(attacker: DuelSide, defender: DuelSide, isDefending: boolean, { hourIndex, from, to }: DuelMoment): boolean {
  const roll = hashedUnit([hourIndex, from, to, textHash(attacker.memberId), textHash(defender.memberId)]);
  return roll < attackerWinChance(attacker, defender, isDefending);
}
