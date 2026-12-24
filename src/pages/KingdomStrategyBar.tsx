import { Box, Select } from "@levkobe/c7one-dev";
import type { PlanAudience } from "../derived/derived";
import { useI18n } from "../i18n/i18n";
import { useCoins } from "./useCoins";
import { contactKinds, garrisonSizes, goalKinds, type ContactKind, type GoalKind, type Strategy } from "../rules/rules";

interface KingdomStrategyBarProps {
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
    garrison: garrisonSizes.map((size) => ({ value: String(size), label: t(`choice.garrison.${size}`) })),
  };
}

export function KingdomStrategyBar({ audience, strategy, onAudienceSelect, onStrategyChange }: KingdomStrategyBarProps) {
  const { t } = useI18n();
  const items = useStrategyItems();
  return (
    <Box flow="row" width="fill" className="c7-align flex-wrap gap-2 px-4 pb-2 sm:px-6">
      <Select aria-label={t("kingdom.who")} items={items.audience} value={audience} onSelect={(value) => onAudienceSelect(value as PlanAudience)} />
      <Select aria-label={t("kingdom.goal")} items={items.goal} value={strategy.goal} onSelect={(value) => onStrategyChange({ goal: value as GoalKind })} />
      <Select
        aria-label={t("kingdom.contact")}
        items={items.contact}
        value={strategy.contact}
        onSelect={(value) => onStrategyChange({ contact: value as ContactKind })}
      />
      <Select
        aria-label={t("kingdom.garrison")}
        items={items.garrison}
        value={String(strategy.garrison)}
        onSelect={(value) => onStrategyChange({ garrison: Number(value) as Strategy["garrison"] })}
      />
    </Box>
  );
}
