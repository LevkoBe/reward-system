import { textHash } from "../textHash";
import { hashedUnit } from "./hashedUnit";

export interface Fighter {
  id: string;
  strength: number;
}

export interface FightResult {
  isFirstDead: boolean;
  isSecondDead: boolean;
}

export function deathChance(ownStrength: number, opponentStrength: number): number {
  return Math.min(1, opponentStrength / ownStrength);
}

function diesInFight(fighter: Fighter, opponent: Fighter, momentSeed: readonly number[]): boolean {
  const roll = hashedUnit([...momentSeed, textHash(fighter.id), textHash(opponent.id)]);
  return roll < deathChance(fighter.strength, opponent.strength);
}

export function foughtOut(first: Fighter, second: Fighter, momentSeed: readonly number[]): FightResult {
  return { isFirstDead: diesInFight(first, second, momentSeed), isSecondDead: diesInFight(second, first, momentSeed) };
}
