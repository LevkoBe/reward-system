import type { Claim, Deed, Review } from "../data/data";
import { multipliedPrice, noCoins, type Price } from "../rules/rules";
import type { DeedPriceLookup } from "./EarnRecords";
import { groupedBy, sum } from "./rowMath";

export interface SubmissionLine {
  key: string;
  deed?: Deed;
  claims: Claim[];
  netCount: number;
  price: Price;
  isMissed: boolean;
  isDeclined: boolean;
  note?: string;
}

export interface DeclinedLine {
  claims: readonly Claim[];
  note?: string;
}

function lineKeyOf(claim: Claim): string {
  return `${claim.deedId}/${claim.cause === "miss" ? "missed" : "done"}`;
}

export interface SubmissionLineSources {
  deedById: ReadonlyMap<string, Deed>;
  priceOfDeed: DeedPriceLookup;
  declineOf: (claim: Claim) => Review | undefined;
}

export function submissionLinesOf(claims: readonly Claim[], { deedById, priceOfDeed, declineOf }: SubmissionLineSources): SubmissionLine[] {
  return [...groupedBy(claims, lineKeyOf)].map(([key, lineClaims]) => {
    const { deedId, cause } = lineClaims[0];
    const netCount = sum(lineClaims.map((claim) => claim.sign));
    const decline = declineOf(lineClaims[0]);
    return {
      key,
      deed: deedById.get(deedId),
      claims: lineClaims,
      netCount,
      price: multipliedPrice(priceOfDeed(deedId) ?? noCoins, netCount),
      isMissed: cause === "miss",
      isDeclined: decline !== undefined,
      note: decline?.note,
    };
  });
}
