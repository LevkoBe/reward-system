import type { ProgressEvent } from "@levkobe/c7one-dev/progression";
import type { Claim } from "../data/data";

export function deedEvents(approvedClaims: readonly Claim[]): ProgressEvent[] {
  return approvedClaims.map((claim) => ({
    at: claim.at,
    amount: claim.sign,
    key: claim.deedId,
  }));
}
