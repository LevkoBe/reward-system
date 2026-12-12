import type { Claim, Deed, Order, Review, Reward, SponsorReview } from "../data/data";
import type { Price } from "../rules/rules";
import { ledgerAmountOf } from "./balance";
import type { EarnRecords } from "./EarnRecords";
import { deedPriceOf, rewardPriceOf } from "./itemPrices";
import type { OwedEntry } from "./owedEntry";
import { isSponsored, sponsorIdOf, type OwnedItem } from "./Publications";
import { rowById } from "./rowMath";
import type { SpendRecords } from "./SpendRecords";

interface Request {
  id: string;
  memberId: string;
}

export function sponsorPaymentKey(requestId: string): string {
  return `sponsor:${requestId}`;
}

export function sponsorIdByRequest<Item extends OwnedItem, Asked extends Request>(
  requests: readonly Asked[],
  itemOf: (request: Asked) => Item | undefined,
): Map<string, string> {
  return new Map(
    requests.flatMap((request) => {
      const item = itemOf(request);
      const sponsorId = item && sponsorIdOf(item);
      return sponsorId === undefined || sponsorId === request.memberId ? [] : [[request.id, sponsorId] as const];
    }),
  );
}

function asReview({ id, requestId, verdict, at }: SponsorReview): Review {
  return { id, requestId, verdict, at, winnerId: undefined, note: undefined };
}

export function withTrustedSponsorReviews(
  reviews: readonly Review[],
  sponsorReviews: readonly SponsorReview[],
  sponsorIdOfRequestId: ReadonlyMap<string, string>,
): Review[] {
  const trusted = sponsorReviews.filter((review) => sponsorIdOfRequestId.get(review.requestId) === review.memberId);
  return [...reviews, ...trusted.map(asReview)];
}

export interface SponsorshipUse {
  hasRoom: () => boolean;
  hasRequested: () => boolean;
}

export function isSponsorshipUsedUp(item: OwnedItem, viewerId: string, use: SponsorshipUse): boolean {
  return isSponsored(item) && item.ownerId !== viewerId && !use.hasRequested() && !use.hasRoom();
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
      ...ledgerAmountOf({ ...requesterPrice, count: -requesterPrice.count }),
      requestId: sponsorPaymentKey(requestId),
      counterpartId: requesterId,
      note,
    },
  ];
}

function owedForClaim(earnRecords: EarnRecords, claim: Claim, deed: Deed | undefined, sponsorId: string): OwedEntry[] {
  const isUnpaidApproval = earnRecords.requestState(claim.id) === "approved" && earnRecords.payoutsOf(claim).length === 0;
  if (!deed || !isUnpaidApproval) return [];
  return paymentEntriesOf({
    requestId: claim.id,
    requesterId: claim.memberId,
    sponsorId,
    requesterType: "earn",
    requesterPrice: { ...deedPriceOf(deed), count: claim.sign },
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
    requesterPrice: { ...rewardPriceOf(reward), count: -reward.cost },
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
