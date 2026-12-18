import { Check, ChevronRight, Lock } from "lucide-react";
import type { MilestoneProgress } from "@levkobe/c7one-dev/progression";
import { Body, Box, Icon, Item, Table, type ColumnDef } from "@levkobe/c7one-dev";
import { useRows, type Achievement } from "../data/data";
import { achievementBonusOf, balance, thresholdsOf, type Purse } from "../derived/derived";
import { useI18n } from "../i18n/i18n";
import type { AchievementRule, Price } from "../rules/rules";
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

interface LevelRow {
  level: number;
  target: number;
  bonus: Price;
  state: LevelState;
}

function levelRowsOf(achievement: Achievement, reachedLevel: number): LevelRow[] {
  return thresholdsOf(achievement).map((target, index) => ({
    level: index + 1,
    target,
    bonus: achievementBonusOf(achievement, index + 1),
    state: levelStateOf(index + 1, reachedLevel),
  }));
}

function AchievementLevels({ achievement, reachedLevel }: { achievement: Achievement; reachedLevel: number }) {
  const { t } = useI18n();
  const columns: ColumnDef<LevelRow>[] = [
    { key: "level", header: t("achievement.column.level"), align: "center" },
    { key: "target", header: t("achievement.column.goal"), align: "center" },
    {
      key: "bonus",
      header: t("achievement.column.bonus"),
      align: "right",
      render: (_, row) => <CoinBadge price={row.bonus} />,
    },
    {
      key: "state",
      header: t("achievement.column.state"),
      render: (_, row) => <LabelledState state={row.state} />,
    },
  ];
  return (
    <Table
      data={levelRowsOf(achievement, reachedLevel)}
      columns={columns}
      rowClassName={(row) => (row.state === "locked" ? "text-fg-muted" : undefined)}
    />
  );
}

function LabelledState({ state }: { state: LevelState }) {
  const { t } = useI18n();
  return (
    <Box flow="row" className="inline-flex items-center gap-1.5">
      <Icon icon={iconByLevelState[state]} />
      {t(`achievement.state.${state}`)}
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
