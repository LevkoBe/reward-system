import {
  addDays,
  dateRangeOf,
  dayKeyOf,
  startOfDay,
  totalByDayKey,
} from "@levkobe/c7one-dev";
import {
  isWithin,
  streak,
  type ProgressEvent,
  type TimeWindow,
} from "@levkobe/c7one-dev/progression";
import type { Claim, Deed, LedgerEntry } from "../data/data";
import { missedDaysAllowed } from "../rules/rules";
import { copperValueOfEntry, lifetimeEntries } from "./balance";
import { categoryChain } from "./categoryChain";
import { deedEvents, type EarnCatalog } from "./deedEvents";
import { isRepeatable } from "./deedKind";
import { groupedBy, sum } from "./rowMath";

export interface DailyEarning {
  day: Date;
  earned: number;
}

export interface CategoryEarning {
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

function daysFrom(first: Date, last: Date): Date[] {
  const days: Date[] = [];
  for (let day = startOfDay(first); day <= last; day = addDays(day, 1))
    days.push(day);
  return days;
}

function datedByCompletion(
  entry: LedgerEntry,
  claimAtById: ReadonlyMap<string, string>,
): LedgerEntry {
  const completedAt = entry.requestId && claimAtById.get(entry.requestId);
  return completedAt ? { ...entry, at: completedAt } : entry;
}

export class MemberStats {
  private readonly earnings: LedgerEntry[];
  private readonly events: ProgressEvent[];

  constructor(
    memberId: string,
    ledger: readonly LedgerEntry[],
    private readonly approvedClaims: readonly Claim[],
    private readonly catalog: EarnCatalog,
    private readonly now: Date,
  ) {
    const claimAtById = new Map(
      approvedClaims.map((claim) => [claim.id, claim.at]),
    );
    this.earnings = lifetimeEntries(memberId, ledger).map((entry) =>
      datedByCompletion(entry, claimAtById),
    );
    this.events = deedEvents(approvedClaims, catalog);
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
    const claimById = new Map(
      this.approvedClaims.map((claim) => [claim.id, claim]),
    );
    const deedEarnings = this.earnings.filter(
      (entry) => entry.type === "earn" && isWithin(entry.at, window),
    );
    const earningsByCategory = groupedBy(deedEarnings, (entry) =>
      this.topCategoryOf(claimById.get(entry.requestId ?? "")),
    );
    return [...earningsByCategory].map(([categoryId, entries]) => ({
      category:
        this.catalog.categories.find((category) => category.id === categoryId)
          ?.name ?? "",
      earned: sum(entries.map(copperValueOfEntry)),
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
      }))
      .filter((deedStreak) => deedStreak.best > 0)
      .sort((first, second) => second.current - first.current);
  }

  bestStreak(): number {
    return Math.max(0, ...this.streaks().map((deedStreak) => deedStreak.best));
  }

  private topCategoryOf(claim: Claim | undefined): string | undefined {
    const deed = this.catalog.deeds.find(
      (candidate) => candidate.id === claim?.deedId,
    );
    const chain = categoryChain(deed?.categoryId, this.catalog.categories);
    return chain[chain.length - 1];
  }

  private eventsOf(deed: Deed): ProgressEvent[] {
    return this.events.filter((event) => event.key === deed.id);
  }
}
