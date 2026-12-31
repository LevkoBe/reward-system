import { SlidersHorizontal } from "lucide-react";
import { Body, Box, FormField, IconButton, Modal, Select, type Entries } from "@levkobe/c7one-dev";
import { useI18n } from "../i18n/i18n";
import {
  contactKinds,
  goalKinds,
  headcountKinds,
  ranksReachableMarks,
  reachedKinds,
  type ContactKind,
  type GoalKind,
  type HeadcountKind,
  type Priorities,
  type ReachedKind,
  type Strategy,
} from "../rules/rules";
import { KingdomPriorities } from "./KingdomPriorities";

interface KingdomStrategyDialogProps {
  disabled: boolean;
  strategy: Strategy;
  onStrategyChange: (change: Partial<Strategy>) => void;
  priorities: Priorities;
  onPrioritiesChange: (priorities: Priorities) => void;
}

function useStrategyItems() {
  const { t } = useI18n();
  return {
    headcount: headcountKinds.map((headcount) => ({ value: headcount, label: t(`choice.headcount.${headcount}`) })),
    goal: goalKinds.map((goal) => ({ value: goal, label: t(`choice.goal.${goal}`) })),
    contact: contactKinds.map((contact) => ({ value: contact, label: t(`choice.contact.${contact}`) })),
    onReached: reachedKinds.map((onReached) => ({ value: onReached, label: t(`choice.reached.${onReached}`) })),
  };
}

interface LabeledSelectProps {
  id: string;
  label: string;
  items: Entries;
  value: string;
  onSelect: (value: string) => void;
}

function LabeledSelect({ id, label, ...selectProps }: LabeledSelectProps) {
  return (
    <FormField id={id} label={label}>
      <Select id={id} width="fill" {...selectProps} />
    </FormField>
  );
}

export function KingdomStrategyDialog({ disabled, strategy, onStrategyChange, priorities, onPrioritiesChange }: KingdomStrategyDialogProps) {
  const { t } = useI18n();
  const items = useStrategyItems();
  return (
    <Modal title={t("kingdom.strategy")} trigger={<IconButton icon={SlidersHorizontal} label={t("kingdom.strategy")} disabled={disabled} />}>
      <Box flow="column" width="fill" className="gap-3">
        <Body className="text-sm text-fg-muted">{t("kingdom.strategyHint")}</Body>
        <LabeledSelect
          id="kingdom-who"
          label={t("kingdom.who")}
          items={items.headcount}
          value={strategy.headcount}
          onSelect={(value) => onStrategyChange({ headcount: value as HeadcountKind })}
        />
        <LabeledSelect
          id="kingdom-goal"
          label={t("kingdom.goal")}
          items={items.goal}
          value={strategy.goal}
          onSelect={(value) => onStrategyChange({ goal: value as GoalKind })}
        />
        <LabeledSelect
          id="kingdom-contact"
          label={t("kingdom.contact")}
          items={items.contact}
          value={strategy.contact}
          onSelect={(value) => onStrategyChange({ contact: value as ContactKind })}
        />
        {ranksReachableMarks(strategy.goal) && (
          <LabeledSelect
            id="kingdom-reached"
            label={t("kingdom.onReached")}
            items={items.onReached}
            value={strategy.onReached}
            onSelect={(value) => onStrategyChange({ onReached: value as ReachedKind })}
          />
        )}
        <KingdomPriorities priorities={priorities} onPrioritiesChange={onPrioritiesChange} />
      </Box>
    </Modal>
  );
}
