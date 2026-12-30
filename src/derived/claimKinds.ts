import type { Claim } from "../data/data";

export function isCompletion(claim: Claim): boolean {
  return claim.cause === "step" || claim.cause === "roll";
}

export function isPartial(claim: Claim): boolean {
  return claim.cause === "partial";
}

export function isSkipOrMiss(claim: Claim): boolean {
  return claim.cause === "skip" || claim.cause === "miss";
}

export function isPaid(claim: Claim): boolean {
  return claim.cause !== "skip";
}
