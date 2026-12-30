import {
  levelOf,
  milestoneProgress,
  streak,
  type EventMatch,
  type MilestoneProgress,
  type MilestoneRule,
  type ProgressEvent,
} from "@levkobe/c7one-dev/progression";
import { isRepeatable } from "./deedKind";
import type { Achievement, Deed, LedgerEntry } from "../data/data";
import type { AchievementRule, CountScope, DeedScope } from "../rules/rules";
import { streakTurnOptionsOf } from "./streakOptions";

export interface AchievementCatalog {
  deeds: readonly Deed[];
  achievements: readonly Achievement[];
}

type RuleOfType<Type extends AchievementRule["type"]> = Extract<
  AchievementRule,
  { type: Type }
>;
type MilestoneRuleById = Record<string, MilestoneRule>;
type MilestoneRulesOf<Type extends AchievementRule["type"]> = (
  rule: RuleOfType<Type>,
  deeds: readonly Deed[],
) => MilestoneRuleById;
type ProgressOfRule = {
  [Type in AchievementRule["type"]]: (
    rule: RuleOfType<Type>,
    achievement: Achievement,
  ) => MilestoneProgress;
};

const wholeGroup = "all";

function keyIs(deedId: string): EventMatch {
  return { by: "key", equals: deedId };
}

function ruleByDeedId(
  deeds: readonly Deed[],
  ruleOf: (deed: Deed) => MilestoneRule,
): MilestoneRuleById {
  return Object.fromEntries(deeds.map((deed) => [deed.id, ruleOf(deed)]));
}

function deedsInScope(scope: DeedScope, deeds: readonly Deed[]): readonly Deed[] {
  return scope.scope === "chosenDeeds" ? deeds.filter(({ id }) => scope.deedIds.includes(id)) : deeds;
}

function progressAt(
  measure: number,
  levels: readonly number[],
): MilestoneProgress {
  return {
    ...levelOf(measure, { type: "thresholds", thresholds: levels }),
    measure,
  };
}

export function thresholdsOf(achievement: Achievement): number[] {
  const { levels } = achievement.rule;
  return isGrantedByAdmin(achievement) ? levels.map((_, index) => index + 1) : levels;
}

function isFurther(
  candidate: MilestoneProgress,
  best: MilestoneProgress,
): boolean {
  return (
    candidate.level > best.level ||
    (candidate.level === best.level && candidate.progress > best.progress)
  );
}

export function isGrantedByAdmin(achievement: Achievement): boolean {
  return achievement.rule.type === "manual";
}

export function grantedLevelOf(
  memberLedger: readonly LedgerEntry[],
  achievementId: string,
): number {
  const grantedLevels = memberLedger
    .filter((entry) => entry.achievementId === achievementId)
    .map((entry) => entry.level ?? 0);
  return Math.max(0, ...grantedLevels);
}

type CountRuleOfScope<Scope extends CountScope> = Extract<RuleOfType<"count">, { scope: Scope }>;

const countRulesByScope: {
  [Scope in CountScope]: (rule: CountRuleOfScope<Scope>, deeds: readonly Deed[]) => MilestoneRuleById;
} = {
  all: ({ levels }) => ({ [wholeGroup]: { type: "total", levels } }),
  eachDeed: ({ levels }, deeds) => ruleByDeedId(deeds, ({ id }) => ({ type: "total", where: keyIs(id), levels })),
  chosenDeeds: ({ levels, deedIds }) =>
    Object.fromEntries(deedIds.map((deedId) => [deedId, { type: "total", where: { by: "key", oneOf: deedIds }, levels }])),
};

function countRulesOf(rule: RuleOfType<"count">, deeds: readonly Deed[]): MilestoneRuleById {
  const countRulesOfThisScope = countRulesByScope[rule.scope] as (rule: RuleOfType<"count">, deeds: readonly Deed[]) => MilestoneRuleById;
  return countRulesOfThisScope(rule, deeds);
}

const milestoneRulesByType: {
  [Type in AchievementRule["type"]]?: MilestoneRulesOf<Type>;
} = {
  count: countRulesOf,
  distinct: (rule) => ({
    [wholeGroup]: { type: "distinct", by: "key", levels: rule.levels },
  }),
  streak: (rule, deeds) =>
    ruleByDeedId(deedsInScope(rule, deeds).filter(isRepeatable), (deed) => ({
      type: "streak",
      where: keyIs(deed.id),
      levels: rule.levels,
      ...streakTurnOptionsOf(deed),
    })),
};

export class MemberAchievements {
  private readonly progressByAchievement = new Map<string, MilestoneProgress>();
  private readonly progressByTargetByAchievement = new Map<
    string,
    Record<string, MilestoneProgress>
  >();
  private readonly progressOfRule: ProgressOfRule = {
    count: (_, achievement) => this.furthestTargetProgressOf(achievement),
    distinct: (_, achievement) => this.furthestTargetProgressOf(achievement),
    streak: (_, achievement) => this.furthestTargetProgressOf(achievement),
    parallelStreaks: (rule) =>
      progressAt(this.habitsOnStreakOf(rule.streakLength), rule.levels),
    achievements: (rule) =>
      progressAt(this.levelsReachedElsewhere(), rule.levels),
    manual: (_, achievement) =>
      progressAt(
        grantedLevelOf(this.memberLedger, achievement.id),
        thresholdsOf(achievement),
      ),
  };

  constructor(
    private readonly events: readonly ProgressEvent[],
    private readonly catalog: AchievementCatalog,
    private readonly memberLedger: readonly LedgerEntry[],
    private readonly now: Date,
  ) {}

  progressOf(achievement: Achievement): MilestoneProgress {
    const known = this.progressByAchievement.get(achievement.id);
    if (known) return known;
    const progress = this.computedProgressOf(achievement);
    this.progressByAchievement.set(achievement.id, progress);
    return progress;
  }

  levelOf(achievementId: string): number {
    const achievement = this.catalog.achievements.find(
      (candidate) => candidate.id === achievementId,
    );
    return achievement ? this.progressOf(achievement).level : 0;
  }

  progressFor(
    achievement: Achievement,
    deed: Deed,
  ): MilestoneProgress | undefined {
    return this.progressByTargetOf(achievement)[deed.id];
  }

  linkedTo(deed: Deed): Achievement[] {
    return this.catalog.achievements.filter(
      (achievement) => this.progressFor(achievement, deed) !== undefined,
    );
  }

  private computedProgressOf(achievement: Achievement): MilestoneProgress {
    const progressOfThisRule = this.progressOfRule[achievement.rule.type] as (
      rule: AchievementRule,
      achievement: Achievement,
    ) => MilestoneProgress;
    return progressOfThisRule(achievement.rule, achievement);
  }

  private furthestTargetProgressOf(
    achievement: Achievement,
  ): MilestoneProgress {
    const [firstTarget, ...otherTargets] = Object.values(
      this.progressByTargetOf(achievement),
    );
    if (!firstTarget) return progressAt(0, achievement.rule.levels);
    return otherTargets.reduce(
      (furthest, progress) =>
        isFurther(progress, furthest) ? progress : furthest,
      firstTarget,
    );
  }

  private progressByTargetOf(
    achievement: Achievement,
  ): Record<string, MilestoneProgress> {
    const known = this.progressByTargetByAchievement.get(achievement.id);
    if (known) return known;
    const milestoneRulesOf = milestoneRulesByType[achievement.rule.type] as
      | MilestoneRulesOf<AchievementRule["type"]>
      | undefined;
    const progressByTarget = milestoneRulesOf
      ? milestoneProgress(
          this.events,
          milestoneRulesOf(achievement.rule, this.catalog.deeds),
        )
      : {};
    this.progressByTargetByAchievement.set(achievement.id, progressByTarget);
    return progressByTarget;
  }

  private habitsOnStreakOf(streakLength: number): number {
    return this.catalog.deeds
      .filter(isRepeatable)
      .filter((deed) => this.currentStreakOf(deed) >= streakLength).length;
  }

  private currentStreakOf(deed: Deed): number {
    const deedEvents = this.events.filter((event) => event.key === deed.id);
    return streak(deedEvents, { ...streakTurnOptionsOf(deed), now: this.now }).current;
  }

  private levelsReachedElsewhere(): number {
    return this.catalog.achievements
      .filter((achievement) => achievement.rule.type !== "achievements")
      .reduce(
        (total, achievement) => total + this.progressOf(achievement).level,
        0,
      );
  }
}
