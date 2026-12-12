import type { Claim, Deed, Exchange, LedgerEntry, Order, Review, Reward, Roll, SponsorReview } from "../data/data";
import type { Price } from "../rules/rules";
import { EarnRecords } from "./EarnRecords";
import { ExchangeRecords } from "./ExchangeRecords";
import { rewardPriceOf } from "./itemPrices";
import { claimsOnPublicDeeds, type Publications } from "./Publications";
import { rowById } from "./rowMath";
import { SpendRecords } from "./SpendRecords";
import { sponsorIdByRequest, withTrustedSponsorReviews } from "./sponsorship";

const noPrice: Price = { count: 0, coin: "bronze" };

export interface EarnRows {
  claims: readonly Claim[];
  ledger: readonly LedgerEntry[];
  reviews: readonly Review[];
  sponsorReviews: readonly SponsorReview[];
  rolls: readonly Roll[];
  deeds: readonly Deed[];
  publications: Publications;
}

export interface SpendRows {
  orders: readonly Order[];
  ledger: readonly LedgerEntry[];
  reviews: readonly Review[];
  sponsorReviews: readonly SponsorReview[];
  rewards: readonly Reward[];
  exchanges: readonly Exchange[];
}

export function earnRecordsOf({ claims, ledger, reviews, sponsorReviews, rolls, deeds, publications }: EarnRows): EarnRecords {
  const claimsOnTargets = claimsOnPublicDeeds(claims, publications);
  const deedById = rowById(deeds);
  const sponsorIdByClaimId = sponsorIdByRequest(claimsOnTargets, (claim) => deedById.get(claim.deedId));
  const trustedReviews = withTrustedSponsorReviews(reviews, sponsorReviews, sponsorIdByClaimId);
  return new EarnRecords(claimsOnTargets, ledger, trustedReviews, rolls, sponsorIdByClaimId);
}

export function spendRecordsOf({ orders, ledger, reviews, sponsorReviews, rewards, exchanges }: SpendRows): SpendRecords {
  const rewardById = rowById(rewards);
  const sponsorIdByOrderId = sponsorIdByRequest(orders, (order) => rewardById.get(order.rewardId));
  const trustedReviews = withTrustedSponsorReviews(reviews, sponsorReviews, sponsorIdByOrderId);
  const priceOf = (rewardId: string) => {
    const reward = rewardById.get(rewardId);
    return reward ? rewardPriceOf(reward) : noPrice;
  };
  return new SpendRecords(orders, ledger, trustedReviews, priceOf, sponsorIdByOrderId, new ExchangeRecords(exchanges, ledger));
}
