import type { Claim, Deed, Exchange, LedgerEntry, Order, Review, Reward, Roll, SponsorReview, StepTick, Submission } from "../data/data";
import { noCoins } from "../rules/rules";
import { EarnRecords } from "./EarnRecords";
import { ExchangeRecords } from "./ExchangeRecords";
import { rewardPriceOf } from "./itemPrices";
import { deedSponsorIdOf } from "./deedOwnership";
import { sponsorIdOf } from "./Publications";
import { rowById } from "./rowMath";
import { SpendRecords } from "./SpendRecords";
import { sponsorIdByRequest, withTrustedSponsorReviews } from "./sponsorship";

export interface EarnRows {
  claims: readonly Claim[];
  ledger: readonly LedgerEntry[];
  reviews: readonly Review[];
  sponsorReviews: readonly SponsorReview[];
  rolls: readonly Roll[];
  stepTicks: readonly StepTick[];
  submissions: readonly Submission[];
  fundedDeeds: readonly Deed[];
}

export interface SpendRows {
  orders: readonly Order[];
  ledger: readonly LedgerEntry[];
  reviews: readonly Review[];
  sponsorReviews: readonly SponsorReview[];
  rewards: readonly Reward[];
  exchanges: readonly Exchange[];
}

export function earnRecordsOf({ claims, ledger, reviews, sponsorReviews, rolls, stepTicks, submissions, fundedDeeds }: EarnRows): EarnRecords {
  const deedById = rowById(fundedDeeds);
  const sponsorIdByClaimId = sponsorIdByRequest(claims, (claim) => deedById.get(claim.deedId), deedSponsorIdOf);
  const trustedReviews = withTrustedSponsorReviews(reviews, sponsorReviews, sponsorIdByClaimId);
  return new EarnRecords(claims, ledger, trustedReviews, rolls, sponsorIdByClaimId, stepTicks, submissions);
}

export function spendRecordsOf({ orders, ledger, reviews, sponsorReviews, rewards, exchanges }: SpendRows): SpendRecords {
  const rewardById = rowById(rewards);
  const sponsorIdByOrderId = sponsorIdByRequest(orders, (order) => rewardById.get(order.rewardId), sponsorIdOf);
  const trustedReviews = withTrustedSponsorReviews(reviews, sponsorReviews, sponsorIdByOrderId);
  const priceOf = (rewardId: string) => {
    const reward = rewardById.get(rewardId);
    return reward ? rewardPriceOf(reward) : noCoins;
  };
  return new SpendRecords(orders, ledger, trustedReviews, priceOf, sponsorIdByOrderId, new ExchangeRecords(exchanges, ledger));
}
