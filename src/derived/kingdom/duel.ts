import { defendingMultiplier } from "../../rules/rules";
import { textHash } from "../textHash";
import { hashedUnit } from "./hashedUnit";

interface DuelSide {
  memberId: string;
  value: number;
}

export function attackerWinChance(attacker: DuelSide, defender: DuelSide, isDefending: boolean): number {
  const defense = defender.value * (isDefending ? defendingMultiplier : 1);
  return attacker.value / (attacker.value + defense);
}

interface DuelMoment {
  moveMs: number;
  from: number;
  to: number;
}

export function isWonByAttacker(attacker: DuelSide, defender: DuelSide, isDefending: boolean, { moveMs, from, to }: DuelMoment): boolean {
  const roll = hashedUnit([moveMs, from, to, textHash(attacker.memberId), textHash(defender.memberId)]);
  return roll < attackerWinChance(attacker, defender, isDefending);
}
