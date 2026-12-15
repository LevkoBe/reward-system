import { Check, ChevronRight, Lock } from "lucide-react";
import type { MilestoneProgress } from "@levkobe/c7one-dev/progression";
import { Body, Box, Item } from "@levkobe/c7one-dev";
import { useRows, type Achievement } from "../data/data";
import { achievementBonusOf, balance, thresholdsOf, type Purse } from "../derived/derived";
import { useI18n } from "../i18n/i18n";
import type { AchievementRule } from "../rules/rules";
import { CoinBadge, PurseBadges } from "./CoinBadge";

type LevelState = "reached" | "next" | "locked";
type SentenceByRuleType = {
  [Type in AchievementRule["type"]]: (rule: Extract<AchievementRule, { type: Type }>) => string;
};

const iconByLevelState = { reached: Check, next: ChevronRight, locked: Lock };

function levelStateOf(level: number, reachedLevel: number): LevelState {
  if (level <= reachedLevel) return "reached";
  return level === reachedLevel + 1 ? "next" : "locked";
}

function useRuleSentence(rule: AchievementRule): string {
  const { t } = useI18n();
  const categories = useRows("categories");
  const categoryName = (categoryId: string) => categories.find((category) => category.id === categoryId)?.name ?? "";
  const sentenceByRuleType: SentenceByRuleType = {
    count: ({ scope }) => t(`achievement.counts.count.${scope}`),
    distinct: ({ of }) => t(`achievement.counts.distinct.${of}`),
    countIn: ({ categoryId }) => t("achievement.counts.countIn", { category: categoryName(categoryId) }),
    trials: ({ categoryId }) => t("achievement.counts.trials", { category: categoryName(categoryId) }),
    parallelStreaks: ({ days }) => t("achievement.counts.parallelStreaks", { days }),
    streak: () => t("achievement.counts.streak"),
    betsWon: () => t("achievement.counts.betsWon"),
    achievements: () => t("achievement.counts.achievements"),
    manual: () => t("achievement.counts.manual"),
  };
  const sentenceOfThisRule = sentenceByRuleType[rule.type] as (rule: AchievementRule) => string;
  return sentenceOfThisRule(rule);
}

function useReceivedPurse(achievementId: string, memberId: string): Purse {
  const ledger = useRows("ledger");
  return balance(memberId, ledger.filter((entry) => entry.achievementId === achievementId));
}

function AchievementLevels({ achievement, reachedLevel }: { achievement: Achievement; reachedLevel: number }) {
  const { t } = useI18n();
  return (
    <Box flow="column" width="fill">
      {thresholdsOf(achievement).map((target, index) => {
        const level = index + 1;
        const state = levelStateOf(level, reachedLevel);
        return (
          <Item
            key={level}
            icon={iconByLevelState[state]}
            description={t(`achievement.state.${state}`)}
            trailing={<CoinBadge price={achievementBonusOf(achievement, level)} />}
            className={state === "locked" ? "text-fg-muted" : undefined}
          >
            {t("achievement.levelTarget", { level, target })}
          </Item>
        );
      })}
    </Box>
  );
}

export function AchievementInfo({
  achievement,
  progress,
  memberId,
}: {
  achievement: Achievement;
  progress: MilestoneProgress;
  memberId: string;
}) {
  const { t } = useI18n();
  const received = useReceivedPurse(achievement.id, memberId);
  return (
    <Box flow="column" width="fill" className="gap-3">
      <Body>{useRuleSentence(achievement.rule)}</Body>
      <Body muted>{t("achievement.measure", { measure: progress.measure })}</Body>
      <AchievementLevels achievement={achievement} reachedLevel={progress.level} />
      <Item trailing={<PurseBadges purse={received} />}>{t("achievement.received")}</Item>
    </Box>
  );
}
