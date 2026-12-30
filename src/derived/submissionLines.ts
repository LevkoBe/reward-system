import type { Claim, Deed, Review } from "../data/data";
import { noCoins, type ClaimCause } from "../rules/rules";
import { isPartial } from "./claimKinds";
import type { DeedPriceLookup } from "./EarnRecords";
import { claimPriceOf } from "./itemPrices";
import { Purse } from "./Purse";
import { groupedBy, sum } from "./rowMath";

export interface SubmissionLine {
  key: string;
  deed?: Deed;
  claims: Claim[];
  netCount: number;
  purse: Purse;
  partialShare?: number;
  isMissed: boolean;
  isDeclined: boolean;
  note?: string;
}

export interface DeclinedLine {
  claims: readonly Claim[];
  note?: string;
}

const lineNameByCause: Partial<Record<ClaimCause, string>> = { miss: "missed", partial: "partial" };

function lineKeyOf(claim: Claim): string {
  return `${claim.deedId}/${lineNameByCause[claim.cause] ?? "done"}`;
}

export function partialShareOf(claim: Claim): number | undefined {
  return isPartial(claim) ? claim.shareAfter : undefined;
}

export interface SubmissionLineSources {
  deedById: ReadonlyMap<string, Deed>;
  priceOfDeed: DeedPriceLookup;
  declineOf: (claim: Claim) => Review | undefined;
}

export function submissionLinesOf(claims: readonly Claim[], { deedById, priceOfDeed, declineOf }: SubmissionLineSources): SubmissionLine[] {
  return [...groupedBy(claims, lineKeyOf)].map(([key, lineClaims]) => {
    const { deedId, cause } = lineClaims[0];
    const deedPrice = priceOfDeed(deedId) ?? noCoins;
    const decline = declineOf(lineClaims[0]);
    return {
      key,
      deed: deedById.get(deedId),
      claims: lineClaims,
      netCount: sum(lineClaims.map((claim) => claim.sign)),
      purse: Purse.of(lineClaims.map((claim) => claimPriceOf(claim, deedPrice))),
      partialShare: partialShareOf(lineClaims[lineClaims.length - 1]),
      isMissed: cause === "miss",
      isDeclined: decline !== undefined,
      note: decline?.note,
    };
  });
}
