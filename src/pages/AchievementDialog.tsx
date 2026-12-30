import { useMemo, useState } from "react";
import { Trophy } from "lucide-react";
import {
  Box,
  Form,
  Modal,
  Select,
} from "@levkobe/c7one-dev";
import { useTable, type Achievement, type Member } from "../data/data";
import { isMentor, ownershipFor } from "../derived/derived";
import { useI18n } from "../i18n/i18n";
import {
  achievementRuleTypes,
  chosenDeedIdsOf,
  countScopes,
  streakScopes,
  defaultBonusRate,
  type AchievementRule,
  type AchievementRuleType,
  type CountScope,
  type DeedScope,
} from "../rules/rules";
import { CreateButton } from "./CreateButton";
import { useDeedChoiceItems } from "./useDeedChoiceItems";

type RuleValues = Record<string, unknown>;

const scopesByRuleType: Partial<Record<AchievementRuleType, readonly CountScope[]>> = {
  count: countScopes,
  streak: streakScopes,
};

const defaultAchievementIcon = "award";
const defaultStreakLength = 2;

function deedScopeOf(values: RuleValues): DeedScope {
  return values.scope === "chosenDeeds" ? { scope: "chosenDeeds", deedIds: values.deedIds as string[] } : { scope: "eachDeed" };
}

function ruleOf(type: AchievementRuleType, levels: number[], values: RuleValues): AchievementRule {
  if (type === "count") return { type, levels, ...(values.scope === "all" ? { scope: "all" } : deedScopeOf(values)) };
  if (type === "streak") return { type, levels, ...deedScopeOf(values) };
  if (type === "parallelStreaks") return { type, streakLength: Number(values.streakLength), levels };
  return { type, levels };
}

function levelsOf(levelTexts: readonly string[]): number[] {
  return [...new Set(levelTexts.map(Number))].sort((left, right) => left - right);
}

function areValidLevels(levelTexts: readonly string[]): boolean {
  const levels = levelsOf(levelTexts);
  return levels.length > 0 && levels.every((level) => Number.isInteger(level) && level > 0);
}

function useDeedIdsItem(savedRule: AchievementRule | undefined) {
  const { t } = useI18n();
  const savedDeedIds = useMemo(() => (savedRule ? chosenDeedIdsOf(savedRule) : []), [savedRule]);
  const items = useDeedChoiceItems(savedDeedIds);
  return {
    name: "deedIds",
    type: "multiCombobox",
    label: t("rule.deedIds"),
    description: t("rule.deedIdsHint"),
    validate: true,
    props: {
      items,
      defaultValues: savedDeedIds.filter((deedId) => items.some(({ value }) => value === deedId)),
      placeholder: t("rule.deedIdsPlaceholder"),
    },
  } as const;
}

function useScopeItems(type: AchievementRuleType, savedRule: AchievementRule | undefined) {
  const { t } = useI18n();
  const scopes = scopesByRuleType[type] ?? [];
  const [scope, setScope] = useState<string | undefined>(savedRule && "scope" in savedRule ? savedRule.scope : scopes[0]);
  const deedIdsItem = useDeedIdsItem(savedRule);
  if (scopes.length === 0) return [];
  const scopeItem = {
    name: "scope",
    type: "select",
    label: t("rule.scope"),
    validate: true,
    props: {
      items: scopes.map((value) => ({ value, label: t(`choice.scope.${value}`) })),
      defaultValue: scope,
      onSelect: setScope,
    },
  } as const;
  return scope === "chosenDeeds" ? [scopeItem, deedIdsItem] : [scopeItem];
}

function useStreakLengthItems(type: AchievementRuleType, savedRule: AchievementRule | undefined) {
  const { t } = useI18n();
  const streakLengthItem = {
    name: "streakLength",
    type: "number",
    label: t("rule.streakLength"),
    validate: true,
    props: { min: 1, defaultValue: savedRule?.type === "parallelStreaks" ? savedRule.streakLength : defaultStreakLength },
  } as const;
  return type === "parallelStreaks" ? [streakLengthItem] : [];
}

function useBonusItems(isMentor: boolean, savedBonusRate = defaultBonusRate) {
  const { t } = useI18n();
  const bonusRateItem = {
    name: "bonusRate",
    type: "number",
    label: t("field.achievements.bonusRate"),
    description: t("field.achievements.bonusRateHint"),
    validate: true,
    props: { min: 0, defaultValue: savedBonusRate },
  } as const;
  return isMentor ? [bonusRateItem] : [];
}

type AchievementContent = Pick<Achievement, "name" | "icon" | "rule" | "bonusRate">;

interface AchievementFormProps {
  member: Member;
  achievement?: Achievement;
  submit: string;
  onSubmit: (content: AchievementContent) => void;
}

function AchievementContentForm({ member, achievement, submit, onSubmit, type }: AchievementFormProps & { type: AchievementRuleType }) {
  const { t } = useI18n();
  const savedRule = achievement?.rule.type === type ? achievement.rule : undefined;
  const scopeItems = useScopeItems(type, savedRule);
  const streakLengthItems = useStreakLengthItems(type, savedRule);
  const bonusItems = useBonusItems(isMentor(member), achievement?.bonusRate);
  return (
    <Form
      items={[
        {
          name: "name",
          label: t("field.achievements.name"),
          validate: true,
          props: { defaultValue: achievement?.name },
        },
        {
          name: "icon",
          type: "icon",
          label: t("field.achievements.icon"),
          validate: true,
          props: { defaultValue: achievement?.icon ?? defaultAchievementIcon },
        },
        ...scopeItems,
        ...streakLengthItems,
        {
          name: "levels",
          type: "chips",
          label: t("rule.levels"),
          description: t("rule.levelsHint"),
          validate: (levelTexts) => (areValidLevels(levelTexts) ? undefined : t("rule.levelsInvalid")),
          props: { defaultValues: achievement?.rule.levels.map(String) },
        },
        ...bonusItems,
      ]}
      submit={submit}
      onSubmit={(values) =>
        onSubmit({
          name: String(values.name),
          icon: String(values.icon),
          rule: ruleOf(type, levelsOf(values.levels), values),
          bonusRate: Number(values.bonusRate ?? 0),
        })
      }
    />
  );
}

function AchievementForm(props: AchievementFormProps) {
  const { t } = useI18n();
  const [type, setType] = useState<AchievementRuleType>(props.achievement?.rule.type ?? "count");
  return (
    <Box flow="column" width="fill" className="gap-4">
      <Select
        aria-label={t("rule.type")}
        items={achievementRuleTypes.map((value) => ({ value, label: t(`choice.ruleType.${value}`) }))}
        value={type}
        onSelect={(value) => setType(value as AchievementRuleType)}
      />
      <AchievementContentForm key={type} type={type} {...props} />
    </Box>
  );
}

export function NewAchievementButton({ creator }: { creator: Member }) {
  const { t } = useI18n();
  const achievements = useTable("achievements");
  const [isOpen, setIsOpen] = useState(false);
  const create = (content: AchievementContent) => {
    achievements.insert({ ...content, ...ownershipFor(creator) });
    setIsOpen(false);
  };
  return (
    <>
      <CreateButton icon={Trophy} label={t("create.achievements")} onClick={() => setIsOpen(true)} />
      <Modal open={isOpen} onOpenChange={setIsOpen} title={t("create.achievements")}>
        <AchievementForm member={creator} submit={t("create.submit")} onSubmit={create} />
      </Modal>
    </>
  );
}

interface EditAchievementDialogProps {
  achievement: Achievement;
  editor: Member;
  onClose: () => void;
}

export function EditAchievementDialog({ achievement, editor, onClose }: EditAchievementDialogProps) {
  const { t } = useI18n();
  const achievements = useTable("achievements");
  const save = (content: AchievementContent) => {
    achievements.update(achievement.id, content);
    onClose();
  };
  return (
    <Modal open onOpenChange={(open) => !open && onClose()} title={t("achievements.editTitle", { name: achievement.name })}>
      <AchievementForm member={editor} achievement={achievement} submit={t("achievements.save")} onSubmit={save} />
    </Modal>
  );
}
