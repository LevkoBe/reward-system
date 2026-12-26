import type { ReactNode } from "react";
import { SlidersHorizontal } from "lucide-react";
import { Body, Box, IconButton, Label, Modal, Select, type Entries } from "@levkobe/c7one-dev";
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
  type ReachedKind,
  type Strategy,
} from "../rules/rules";
import { CountInput } from "./CountInput";

interface KingdomStrategyDialogProps {
  disabled: boolean;
  strategy: Strategy;
  onStrategyChange: (change: Partial<Strategy>) => void;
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

interface LabeledFieldProps {
  id: string;
  label: string;
  children: ReactNode;
}

function LabeledField({ id, label, children }: LabeledFieldProps) {
  return (
    <Box flow="column" width="fill" className="gap-1">
      <Label htmlFor={id}>{label}</Label>
      {children}
    </Box>
  );
}

interface LabeledSelectProps extends Omit<LabeledFieldProps, "children"> {
  items: Entries;
  value: string;
  onSelect: (value: string) => void;
}

function LabeledSelect({ id, label, ...selectProps }: LabeledSelectProps) {
  return (
    <LabeledField id={id} label={label}>
      <Select id={id} width="fill" {...selectProps} />
    </LabeledField>
  );
}

export function KingdomStrategyDialog({ disabled, strategy, onStrategyChange }: KingdomStrategyDialogProps) {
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
        <LabeledField id="kingdom-garrison" label={t("kingdom.garrison")}>
          <CountInput
            id="kingdom-garrison"
            count={strategy.garrison}
            onCountChange={(garrison) => onStrategyChange({ garrison })}
          />
        </LabeledField>
        {ranksReachableMarks(strategy.goal) && (
          <LabeledSelect
            id="kingdom-reached"
            label={t("kingdom.onReached")}
            items={items.onReached}
            value={strategy.onReached}
            onSelect={(value) => onStrategyChange({ onReached: value as ReachedKind })}
          />
        )}
      </Box>
    </Modal>
  );
}
