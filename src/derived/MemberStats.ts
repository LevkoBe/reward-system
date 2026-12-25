import {
  addDays,
  dateRangeOf,
  dayKeyOf,
  totalByDayKey,
} from "@levkobe/c7one-dev";
import {
  isWithin,
  streak,
  type ProgressEvent,
  type TimeWindow,
} from "@levkobe/c7one-dev/progression";
import type { Category, Claim, Deed, LedgerEntry } from "../data/data";
import { copperValueOfPrice, missedDaysAllowed } from "../rules/rules";
import { copperValueOfEntry, lifetimeEntries } from "./balance";
import { categoryChain } from "./categoryChain";
import { daysFrom } from "./daysFrom";
import { deedEvents } from "./deedEvents";
import { isRepeatable } from "./deedKind";
import { claimPriceOf } from "./itemPrices";
import { groupedBy, rowById, sum } from "./rowMath";
import { streakmapRowsOf, type StreakmapRow } from "./streakmap";

export interface DailyEarning {
  day: Date;
  earned: number;
}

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

function datedByCompletion(
  entry: LedgerEntry,
  completedAtByRequestId: ReadonlyMap<string, string>,
): LedgerEntry {
  const completedAt = entry.requestId && completedAtByRequestId.get(entry.requestId);
  return completedAt ? { ...entry, at: completedAt } : entry;
}

export class MemberStats {
  private readonly earnings: LedgerEntry[];
  private readonly events: ProgressEvent[];
  private readonly deedById: Map<string, Deed>;

  constructor(
    memberId: string,
    ledger: readonly LedgerEntry[],
    private readonly approvedClaims: readonly Claim[],
    private readonly catalog: EarnCatalog,
    private readonly now: Date,
    completedAtByRequestId: ReadonlyMap<string, string>,
  ) {
    this.earnings = lifetimeEntries(memberId, ledger).map((entry) =>
      datedByCompletion(entry, completedAtByRequestId),
    );
    this.events = deedEvents(approvedClaims);
    this.deedById = rowById(catalog.deeds);
  }

  dailyEarnings(window: TimeWindow): DailyEarning[] {
    const earnings = this.earnings.filter((entry) =>
      isWithin(entry.at, window),
    );
    const range = dateRangeOf(earnings.map((entry) => new Date(entry.at)));
    if (!range) return [];
    const earnedByDay = totalByDayKey(
      earnings,
      (entry) => new Date(entry.at),
      copperValueOfEntry,
    );
    const last = window.end < this.now ? addDays(window.end, -1) : this.now;
    return daysFrom(range.earliest, last).map((day) => ({
      day,
      earned: earnedByDay.get(dayKeyOf(day)) ?? 0,
    }));
  }

  earnedByTopCategory(window: TimeWindow): CategoryEarning[] {
    const claimsInWindow = this.approvedClaims.filter((claim) => isWithin(claim.at, window));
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
    return this.approvedClaims.map((claim) => ({
      date: new Date(claim.at),
      value: claim.sign,
    }));
  }

  streaks(): DeedStreak[] {
    return this.catalog.deeds
      .filter(isRepeatable)
      .map((deed) => ({
        deed,
        ...streak(this.eventsOf(deed), {
          maxMissedDays: missedDaysAllowed,
          now: this.now,
        }),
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
    return deed ? copperValueOfPrice(claimPriceOf(claim, deed)) : 0;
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
