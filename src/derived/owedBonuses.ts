import {
  levelOf,
  streak,
  type ProgressEvent,
} from "@levkobe/c7one-dev/progression";
import type { Achievement, Deed, LedgerEntry, Member } from "../data/data";
import {
  copperValueOfPrice,
  missedDaysAllowed,
  priceOfShare,
  streakBonusRate,
  streakBonusThresholds,
  type Price,
} from "../rules/rules";
import { deedEvents } from "./deedEvents";
import { deedPriceOf } from "./itemPrices";
import { isPublic } from "./Publications";
import { isBankFunded } from "./deedOwnership";
import { groupedBy } from "./rowMath";
import type { EarnRecords } from "./EarnRecords";
import type { OfferRecords } from "./OfferRecords";
import { ledgerAmountOf } from "./balance";
import { achievementBonusOf } from "./achievementBonus";
import type { OwedEntry } from "./owedEntry";
import { isRepeatable } from "./deedKind";
import {
  isGrantedByAdmin,
  MemberAchievements,
  type AchievementCatalog,
} from "./MemberAchievements";

export interface GroupProgress {
  members: readonly Member[];
  catalog: AchievementCatalog;
  records: EarnRecords;
  offers: OfferRecords;
  ledger: readonly LedgerEntry[];
}

function levelsUpTo(level: number): number[] {
  return Array.from({ length: level }, (_, index) => index + 1);
}

export function streakBonusKey(deedId: string, level: number): string {
  return `streak:${deedId}:${level}`;
}

function hasAchievementBonus(
  memberLedger: readonly LedgerEntry[],
  achievementId: string,
  level: number,
): boolean {
  return memberLedger.some(
    (entry) => entry.achievementId === achievementId && entry.level === level,
  );
}

function hasStreakBonus(
  memberLedger: readonly LedgerEntry[],
  deedId: string,
  level: number,
): boolean {
  return memberLedger.some(
    (entry) => entry.requestId === streakBonusKey(deedId, level),
  );
}

function owedAchievementBonuses(
  memberId: string,
  achievements: MemberAchievements,
  automatic: readonly Achievement[],
  memberLedger: readonly LedgerEntry[],
): OwedEntry[] {
  return automatic.flatMap((achievement) =>
    levelsUpTo(achievements.progressOf(achievement).level)
      .filter(
        (level) => !hasAchievementBonus(memberLedger, achievement.id, level),
      )
      .map((level) => ({
        memberId,
        type: "bonus" as const,
        ...ledgerAmountOf(achievementBonusOf(achievement, level)),
        achievementId: achievement.id,
        level,
        note: achievement.name,
      })),
  );
}

function streakBonusLevelOf(
  deed: Deed,
  events: readonly ProgressEvent[],
  now: Date,
): number {
  const deedEventsOnly = events.filter((event) => event.key === deed.id);
  const { best } = streak(deedEventsOnly, {
    maxMissedDays: missedDaysAllowed,
    now,
  });
  return levelOf(best, {
    type: "thresholds",
    thresholds: streakBonusThresholds,
  }).level;
}

function streakBonusOf(deed: Deed, level: number): Price {
  const streakDays = streakBonusThresholds[level - 1];
  return priceOfShare(copperValueOfPrice(deedPriceOf(deed)) * streakDays, streakBonusRate);
}

function owedStreakBonuses(
  memberId: string,
  habits: readonly Deed[],
  events: readonly ProgressEvent[],
  memberLedger: readonly LedgerEntry[],
  now: Date,
): OwedEntry[] {
  return habits.flatMap((deed) =>
    levelsUpTo(streakBonusLevelOf(deed, events, now))
      .filter((level) => !hasStreakBonus(memberLedger, deed.id, level))
      .map((level) => ({
        memberId,
        type: "bonus" as const,
        ...ledgerAmountOf(streakBonusOf(deed, level)),
        requestId: streakBonusKey(deed.id, level),
        level,
        note: deed.name,
      })),
  );
}

export function owedBonuses(
  { members, catalog, records, offers, ledger }: GroupProgress,
  now: Date,
): OwedEntry[] {
  const automatic = catalog.achievements.filter(
    (achievement) => !isGrantedByAdmin(achievement) && isPublic(achievement),
  );
  const ledgerByMemberId = groupedBy(ledger, (entry) => entry.memberId);
  const deedsByOwnerId = groupedBy(catalog.deeds, (deed) => deed.ownerId);
  return members
    .filter((member) => member.role === "player")
    .flatMap((member) => {
      const memberLedger = ledgerByMemberId.get(member.id) ?? [];
      const memberCatalog = { ...catalog, deeds: deedsByOwnerId.get(member.id) ?? [] };
      const habits = memberCatalog.deeds.filter((deed) => isRepeatable(deed) && isBankFunded(deed));
      const events = deedEvents(
        records.claimsInState("approved", member.id),
        memberCatalog,
      );
      const betsWon = offers.betWinsOf(member.id).length;
      const achievements = new MemberAchievements(
        events,
        betsWon,
        memberCatalog,
        memberLedger,
        now,
      );
      return [
        ...owedAchievementBonuses(
          member.id,
          achievements,
          automatic,
          memberLedger,
        ),
        ...owedStreakBonuses(member.id, habits, events, memberLedger, now),
      ];
    })
    .filter((entry) => entry.amount > 0);
}
