import { useState } from "react";
import { Plus } from "lucide-react";
import { DynamicIcon, type IconName } from "lucide-react/dynamic";
import {
  Box,
  Button,
  Form,
  Icon,
  Modal,
  Select,
  type FormValue,
} from "@levkobe/c7one-dev";
import { useRows, useTable, type Member } from "../data/data";
import { isMentor, ownershipFor } from "../derived/derived";
import { useI18n } from "../i18n/i18n";
import { useCategoryColors } from "../look/look";
import { coinKinds, type AchievementRule, type CoinKind } from "../rules/rules";
import { categoryItemsOfSide } from "./categoryItems";

type RuleType = AchievementRule["type"];
type RuleField = "scope" | "categoryId" | "of" | "days";
type RuleValues = Partial<Record<RuleField, FormValue>>;

const ruleTypes: readonly RuleType[] = [
  "count",
  "countIn",
  "trials",
  "distinct",
  "streak",
  "parallelStreaks",
  "betsWon",
  "achievements",
  "manual",
];

const ruleFieldsByType: Record<RuleType, readonly RuleField[]> = {
  count: ["scope"],
  countIn: ["categoryId"],
  trials: ["categoryId"],
  distinct: ["of"],
  streak: [],
  parallelStreaks: ["days"],
  betsWon: [],
  achievements: [],
  manual: [],
};

const scopes = ["all", "eachDeed", "eachCategory"] as const;
const distinctTargets = ["deeds", "categories"] as const;
const achievementIcons: readonly IconName[] = [
  "award",
  "medal",
  "trophy",
  "crown",
  "star",
  "flag",
  "sparkles",
  "zap",
  "flame",
  "heart",
];

function ruleOf(
  type: RuleType,
  levels: number[],
  values: RuleValues,
): AchievementRule {
  const text = (field: RuleField) => String(values[field] ?? "");
  const ruleByType: Record<RuleType, () => AchievementRule> = {
    count: () => ({
      type: "count",
      scope: text("scope") as (typeof scopes)[number],
      levels,
    }),
    countIn: () => ({ type: "countIn", categoryId: text("categoryId"), levels }),
    trials: () => ({ type: "trials", categoryId: text("categoryId"), levels }),
    distinct: () => ({
      type: "distinct",
      of: text("of") as (typeof distinctTargets)[number],
      levels,
    }),
    streak: () => ({ type: "streak", levels }),
    parallelStreaks: () => ({
      type: "parallelStreaks",
      days: Number(values.days),
      levels,
    }),
    betsWon: () => ({ type: "betsWon", levels }),
    achievements: () => ({ type: "achievements", levels }),
    manual: () => ({ type: "manual", levels }),
  };
  return ruleByType[type]();
}

function levelsOf(text: string): number[] {
  return text
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean)
    .map(Number);
}

function hasValidLevels(text: string): boolean {
  const levels = levelsOf(text);
  return levels.length > 0 && levels.every((level) => Number.isInteger(level) && level > 0);
}

function useChoiceItems() {
  const { t } = useI18n();
  return {
    ruleType: ruleTypes.map((value) => ({
      value,
      label: t(`choice.ruleType.${value}`),
    })),
    scope: scopes.map((value) => ({ value, label: t(`choice.scope.${value}`) })),
    of: distinctTargets.map((value) => ({
      value,
      label: t(`choice.of.${value}`),
    })),
  };
}

function useRuleFieldItems(type: RuleType) {
  const { t } = useI18n();
  const choiceItems = useChoiceItems();
  const categoryItems = categoryItemsOfSide(
    useRows("categories"),
    "earn",
    useCategoryColors(),
  );
  const selectOf = (name: RuleField, items: { value: string; label: string }[]) => ({
    name,
    type: "select" as const,
    label: t(`rule.${name}`),
    validate: true as const,
    props: { items, defaultValue: items[0]?.value },
  });
  const itemByField = {
    scope: selectOf("scope", choiceItems.scope),
    of: selectOf("of", choiceItems.of),
    categoryId: selectOf("categoryId", categoryItems),
    days: {
      name: "days",
      type: "number" as const,
      label: t("rule.days"),
      validate: true as const,
      props: { min: 1, defaultValue: 2 },
    },
  };
  return ruleFieldsByType[type].map((field) => itemByField[field]);
}

function useBonusItems(isMentor: boolean) {
  const { t } = useI18n();
  const bonusItem = {
    name: "bonusPerLevel",
    type: "number",
    label: t("field.achievements.bonusPerLevel"),
    validate: true,
    props: { min: 0 },
  } as const;
  const coinItem = {
    name: "coin",
    type: "select",
    label: t("field.achievements.coin"),
    props: {
      items: coinKinds.map((coin) => ({ value: coin, label: t(`choice.coin.${coin}`) })),
      defaultValue: "bronze",
    },
  } as const;
  return isMentor ? [[bonusItem, coinItem] as const] : [];
}

function NewAchievementForm({
  creator,
  type,
  onCreated,
}: {
  creator: Member;
  type: RuleType;
  onCreated: () => void;
}) {
  const { t } = useI18n();
  const achievements = useTable("achievements");
  const ruleFieldItems = useRuleFieldItems(type);
  const bonusItems = useBonusItems(isMentor(creator));
  const iconItems = achievementIcons.map((icon) => ({
    value: icon,
    label: icon,
    icon: <DynamicIcon name={icon} className="size-4" />,
  }));
  return (
    <Form
      items={[
        { name: "name", label: t("field.achievements.name"), validate: true },
        {
          name: "icon",
          type: "select",
          label: t("field.achievements.icon"),
          validate: true,
          props: { items: iconItems, defaultValue: iconItems[0].value },
        },
        ...ruleFieldItems,
        {
          name: "levels",
          label: t("rule.levels"),
          description: t("rule.levelsHint"),
          validate: (text: string) =>
            hasValidLevels(text) ? undefined : t("rule.levelsInvalid"),
        },
        ...bonusItems,
      ]}
      submit={t("create.submit")}
      onSubmit={(values) => {
        achievements.insert({
          name: String(values.name),
          icon: String(values.icon),
          rule: ruleOf(type, levelsOf(String(values.levels)), values),
          bonusPerLevel: Number(values.bonusPerLevel ?? 0),
          coin: (values.coin as CoinKind | undefined) ?? "bronze",
          ...ownershipFor(creator),
        });
        onCreated();
      }}
    />
  );
}

export function NewAchievementButton({ creator }: { creator: Member }) {
  const { t } = useI18n();
  const choiceItems = useChoiceItems();
  const [isOpen, setIsOpen] = useState(false);
  const [type, setType] = useState<RuleType>("count");
  return (
    <>
      <Button variant="secondary" size="sm" onClick={() => setIsOpen(true)}>
        <Icon icon={Plus} />
        {t("create.achievements")}
      </Button>
      <Modal open={isOpen} onOpenChange={setIsOpen} title={t("create.achievements")}>
        <Box flow="column" width="fill" className="gap-4">
          <Select
            aria-label={t("rule.type")}
            items={choiceItems.ruleType}
            value={type}
            onSelect={(value) => setType(value as RuleType)}
          />
          <NewAchievementForm
            key={type}
            creator={creator}
            type={type}
            onCreated={() => setIsOpen(false)}
          />
        </Box>
      </Modal>
    </>
  );
}
