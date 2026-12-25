import { useState } from "react";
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
  countScopes,
  defaultBonusRate,
  type AchievementRule,
  type AchievementRuleType,
  type CountScope,
} from "../rules/rules";
import { CreateButton } from "./CreateButton";

type RuleField = "scope" | "days";
type RuleValues = Record<string, unknown>;

const ruleFieldsByType: Record<AchievementRuleType, readonly RuleField[]> = {
  count: ["scope"],
  distinct: [],
  streak: [],
  parallelStreaks: ["days"],
  betsWon: [],
  achievements: [],
  manual: [],
};

const defaultAchievementIcon = "award";
const defaultStreakDays = 2;

function ruleOf(
  type: AchievementRuleType,
  levels: number[],
  values: RuleValues,
): AchievementRule {
  if (type === "count") return { type, scope: values.scope as CountScope, levels };
  if (type === "parallelStreaks") return { type, days: Number(values.days), levels };
  return { type, levels };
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

function useRuleFieldItems(type: AchievementRuleType, savedRule: RuleValues) {
  const { t } = useI18n();
  const itemByField = {
    scope: {
      name: "scope",
      type: "select" as const,
      label: t("rule.scope"),
      validate: true as const,
      props: {
        items: countScopes.map((value) => ({ value, label: t(`choice.scope.${value}`) })),
        defaultValue: String(savedRule.scope ?? countScopes[0]),
      },
    },
    days: {
      name: "days",
      type: "number" as const,
      label: t("rule.days"),
      validate: true as const,
      props: { min: 1, defaultValue: Number(savedRule.days ?? defaultStreakDays) },
    },
  };
  return ruleFieldsByType[type].map((field) => itemByField[field]);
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
  const ruleFieldItems = useRuleFieldItems(type, { ...achievement?.rule });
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
        ...ruleFieldItems,
        {
          name: "levels",
          label: t("rule.levels"),
          description: t("rule.levelsHint"),
          validate: (text: string) =>
            hasValidLevels(text) ? undefined : t("rule.levelsInvalid"),
          props: { defaultValue: achievement?.rule.levels.join(", ") },
        },
        ...bonusItems,
      ]}
      submit={submit}
      onSubmit={(values) =>
        onSubmit({
          name: String(values.name),
          icon: String(values.icon),
          rule: ruleOf(type, levelsOf(String(values.levels)), values),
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
