import type { ReactNode } from "react";
import { SlidersHorizontal } from "lucide-react";
import { Body, Box, IconButton, Label, Modal, Select, type Entries } from "@levkobe/c7one-dev";
import type { PlanAudience } from "../derived/derived";
import { useI18n } from "../i18n/i18n";
import { contactKinds, goalKinds, type ContactKind, type GoalKind, type Strategy } from "../rules/rules";
import { CountInput } from "./CountInput";
import { useCoins } from "./useCoins";

interface KingdomStrategyDialogProps {
  audience: PlanAudience;
  strategy: Strategy;
  onAudienceSelect: (audience: PlanAudience) => void;
  onStrategyChange: (change: Partial<Strategy>) => void;
}

function useStrategyItems() {
  const { t } = useI18n();
  const { coinItems } = useCoins();
  return {
    audience: [{ value: "all", label: t("choice.audience.all") }, ...coinItems],
    goal: goalKinds.map((goal) => ({ value: goal, label: t(`choice.goal.${goal}`) })),
    contact: contactKinds.map((contact) => ({ value: contact, label: t(`choice.contact.${contact}`) })),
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

export function KingdomStrategyDialog({ audience, strategy, onAudienceSelect, onStrategyChange }: KingdomStrategyDialogProps) {
  const { t } = useI18n();
  const items = useStrategyItems();
  return (
    <Modal title={t("kingdom.strategy")} trigger={<IconButton icon={SlidersHorizontal} label={t("kingdom.strategy")} />}>
      <Box flow="column" width="fill" className="gap-3">
        <Body className="text-sm text-fg-muted">{t("kingdom.strategyHint")}</Body>
        <LabeledSelect
          id="kingdom-who"
          label={t("kingdom.who")}
          items={items.audience}
          value={audience}
          onSelect={(value) => onAudienceSelect(value as PlanAudience)}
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
      </Box>
    </Modal>
  );
}
