import type { Claim, Deed } from "../data/data";
import type { Price } from "../rules/rules";
import { isCompletion } from "./claimKinds";

export const claimBonusKinds = ["roll", "star"] as const;
export type ClaimBonusKind = (typeof claimBonusKinds)[number];
export type BonusPriceByKind = Record<ClaimBonusKind, Price>;

const earnsBonusByKind: Record<ClaimBonusKind, (claim: Claim, deed: Deed | undefined) => boolean> = {
  roll: (claim) => claim.cause === "roll",
  star: (_claim, deed) => deed?.starred === true,
};

export function claimBonusKey(kind: ClaimBonusKind, claimId: string): string {
  return `${kind}:${claimId}`;
}

export function earnsClaimBonus(kind: ClaimBonusKind, claim: Claim, deed: Deed | undefined): boolean {
  return isCompletion(claim) && claim.sign > 0 && earnsBonusByKind[kind](claim, deed);
}
