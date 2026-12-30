import {
  isWithin,
  streak,
  type ProgressEvent,
  type TimeWindow,
} from "@levkobe/c7one-dev/progression";
import type { Category, Claim, Deed, LedgerEntry } from "../data/data";
import { copperValueOfPrice } from "../rules/rules";
import { categoryChain } from "./categoryChain";
import { dailyEarningsByMember, earningsByCompletion, type DailyEarning } from "./dailyEarnings";
import { isCompletion } from "./claimKinds";
import { deedEvents } from "./deedEvents";
import { isRepeatable } from "./deedKind";
import { claimPriceOf, deedPriceOf } from "./itemPrices";
import { groupedBy, rowById, sum } from "./rowMath";
import { streakTurnOptionsOf } from "./streakOptions";
import { streakmapRowsOf, type StreakmapRow } from "./streakmap";

export interface CategoryEarning {
  categoryId: string | undefined;
  category: string;
  earned: number;
}

export interface CompletedDay {
  date: Date;
  value: number;
}

export interface DeedStreak {
  deed: Deed;
  current: number;
  best: number;
}

interface EarnCatalog {
  categories: readonly Category[];
  deeds: readonly Deed[];
}

export class MemberStats {
  private readonly earnings: LedgerEntry[];
  private readonly completions: Claim[];
  private readonly events: ProgressEvent[];
  private readonly deedById: Map<string, Deed>;

  constructor(
    private readonly memberId: string,
    ledger: readonly LedgerEntry[],
    private readonly approvedWork: readonly Claim[],
    private readonly catalog: EarnCatalog,
    private readonly now: Date,
    completedAtByRequestId: ReadonlyMap<string, string>,
  ) {
    this.earnings = earningsByCompletion(memberId, ledger, completedAtByRequestId);
    this.completions = approvedWork.filter(isCompletion);
    this.events = deedEvents(this.completions);
    this.deedById = rowById(catalog.deeds);
  }

  dailyEarnings(window: TimeWindow): DailyEarning[] {
    const [ownEarnings] = dailyEarningsByMember(new Map([[this.memberId, this.earnings]]), window, this.now);
    return ownEarnings?.days ?? [];
  }

  earnedByTopCategory(window: TimeWindow): CategoryEarning[] {
    const claimsInWindow = this.approvedWork.filter((claim) => isWithin(claim.at, window));
    const claimsByCategory = groupedBy(claimsInWindow, (claim) => this.topCategoryOf(claim));
    return [...claimsByCategory].map(([categoryId, claims]) => ({
      categoryId,
      category:
        this.catalog.categories.find((category) => category.id === categoryId)
          ?.name ?? "",
      earned: sum(claims.map((claim) => this.copperValueOfClaim(claim))),
    }));
  }

  completedPerDay(): CompletedDay[] {
    return this.completions.map((claim) => ({
      date: new Date(claim.at),
      value: claim.sign,
    }));
  }

  streaks(): DeedStreak[] {
    return this.catalog.deeds
      .filter(isRepeatable)
      .map((deed) => ({
        deed,
        ...streak(this.eventsOf(deed), { ...streakTurnOptionsOf(deed), now: this.now }),
      }));
  }

  streakmap(skipsAndMisses: readonly Claim[]): StreakmapRow[] {
    return streakmapRowsOf({ deeds: this.catalog.deeds, completions: this.events, skipsAndMisses, now: this.now });
  }

  bestStreak(): number {
    return Math.max(0, ...this.streaks().map((deedStreak) => deedStreak.best));
  }

  private copperValueOfClaim(claim: Claim): number {
    const deed = this.deedById.get(claim.deedId);
    return deed ? copperValueOfPrice(claimPriceOf(claim, deedPriceOf(deed))) : 0;
  }

  private topCategoryOf(claim: Claim): string | undefined {
    const deed = this.deedById.get(claim.deedId);
    const chain = categoryChain(deed?.categoryId, this.catalog.categories);
    return chain[chain.length - 1];
  }

  private eventsOf(deed: Deed): ProgressEvent[] {
    return this.events.filter((event) => event.key === deed.id);
  }
}
