import { useTable } from "../data/data";
import type { SponsorVerdict } from "../rules/rules";
import { reviewAsSponsor } from "./sponsorCommands";

export function useSponsorCommands(sponsorId: string) {
  const sponsorReviews = useTable("sponsorReviews");
  return {
    review: (requestId: string, verdict: SponsorVerdict) =>
      reviewAsSponsor({ sponsorReviews }, sponsorId, requestId, verdict),
  };
}
