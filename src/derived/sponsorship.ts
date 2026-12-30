import type { Claim, Deed, Order, Review, Reward, SponsorReview } from "../data/data";
import { multipliedPrice, type Price } from "../rules/rules";
import { ledgerAmountOf } from "./balance";
import type { EarnRecords } from "./EarnRecords";
import { claimPriceOf, deedPriceOf, rewardPriceOf } from "./itemPrices";
import type { OwedEntry } from "./owedEntry";
import { rowById } from "./rowMath";
import type { SpendRecords } from "./SpendRecords";

interface Request {
  id: string;
  memberId: string;
}

const sponsorPaymentPrefix = "sponsor:";

export function sponsorPaymentKey(requestId: string): string {
  return `${sponsorPaymentPrefix}${requestId}`;
}

export function sponsoredRequestIdOf(paymentKey: string): string {
  return paymentKey.startsWith(sponsorPaymentPrefix) ? paymentKey.slice(sponsorPaymentPrefix.length) : paymentKey;
}

export function sponsorIdByRequest<Item, Asked extends Request>(
  requests: readonly Asked[],
  itemOf: (request: Asked) => Item | undefined,
  sponsorIdOfItem: (item: Item) => string | undefined,
): Map<string, string> {
  return new Map(
    requests.flatMap((request) => {
      const item = itemOf(request);
      const sponsorId = item && sponsorIdOfItem(item);
      return sponsorId === undefined || sponsorId === request.memberId ? [] : [[request.id, sponsorId] as const];
    }),
  );
}

function asReview({ id, requestId, verdict, at }: SponsorReview): Review {
  return { id, requestId, verdict, at, note: undefined };
}

export function withTrustedSponsorReviews(
  reviews: readonly Review[],
  sponsorReviews: readonly SponsorReview[],
  sponsorIdOfRequestId: ReadonlyMap<string, string>,
): Review[] {
  const trusted = sponsorReviews.filter((review) => sponsorIdOfRequestId.get(review.requestId) === review.memberId);
  return [...reviews, ...trusted.map(asReview)];
}

interface SponsoredPayment {
  requestId: string;
  requesterId: string;
  sponsorId: string;
  requesterType: OwedEntry["type"];
  requesterPrice: Price;
  note: string;
}

function paymentEntriesOf({ requestId, requesterId, sponsorId, requesterType, requesterPrice, note }: SponsoredPayment): OwedEntry[] {
  return [
    { memberId: requesterId, type: requesterType, ...ledgerAmountOf(requesterPrice), requestId, counterpartId: sponsorId, note },
    {
      memberId: sponsorId,
      type: "transfer",
      ...ledgerAmountOf(multipliedPrice(requesterPrice, -1)),
      requestId: sponsorPaymentKey(requestId),
      counterpartId: requesterId,
      note,
    },
  ];
}

function owedForClaim(earnRecords: EarnRecords, claim: Claim, deed: Deed | undefined, sponsorId: string): OwedEntry[] {
  const isUnpaidApproval = earnRecords.requestState(claim.id) === "approved" && earnRecords.payoutsOf(claim).length === 0;
  if (!deed || !isUnpaidApproval) return [];
  const requesterPrice = claimPriceOf(claim, deedPriceOf(deed));
  if (requesterPrice.count === 0) return [];
  return paymentEntriesOf({
    requestId: claim.id,
    requesterId: claim.memberId,
    sponsorId,
    requesterType: "earn",
    requesterPrice,
    note: deed.name,
  });
}

function owedForOrder(order: Order, reward: Reward | undefined, sponsorId: string): OwedEntry[] {
  if (!reward) return [];
  return paymentEntriesOf({
    requestId: order.id,
    requesterId: order.memberId,
    sponsorId,
    requesterType: "spend",
    requesterPrice: multipliedPrice(rewardPriceOf(reward), -1),
    note: reward.name,
  });
}

export interface SponsoredRecords {
  earnRecords: EarnRecords;
  spendRecords: SpendRecords;
  deeds: readonly Deed[];
  rewards: readonly Reward[];
}

export function owedSponsorPayments({ earnRecords, spendRecords, deeds, rewards }: SponsoredRecords): OwedEntry[] {
  const deedById = rowById(deeds);
  const rewardById = rowById(rewards);
  const forClaims = earnRecords.claims.flatMap((claim) => {
    const sponsorId = earnRecords.sponsorIdOf(claim.id);
    return sponsorId === undefined ? [] : owedForClaim(earnRecords, claim, deedById.get(claim.deedId), sponsorId);
  });
  const forOrders = spendRecords.unitsInStates(new Set(["approved"])).flatMap((order) => {
    const sponsorId = spendRecords.sponsorIdOf(order.id);
    return sponsorId === undefined ? [] : owedForOrder(order, rewardById.get(order.rewardId), sponsorId);
  });
  return [...forClaims, ...forOrders];
}
