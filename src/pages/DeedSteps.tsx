import { useId, useState } from "react";
import { Plus } from "lucide-react";
import { Box, Button, Checkbox, cn, DraftTextInput, Icon, surfaceClassName } from "@levkobe/c7one-dev";
import { useI18n } from "../i18n/i18n";

interface StepCardProps {
  step: string;
  isTicked: boolean;
  onTickedChange: (isTicked: boolean) => void;
}

function StepCard({ step, isTicked, onTickedChange }: StepCardProps) {
  const id = useId();
  return (
    <Box
      width="fill"
      data-step-card={isTicked ? "ticked" : "open"}
      className={cn(surfaceClassName(), "px-2 py-1", isTicked && "line-through opacity-60")}
    >
      <Checkbox id={id} label={step} checked={isTicked} onCheckedChange={(checked) => onTickedChange(checked === true)} />
    </Box>
  );
}

function NewStepRow({ onStepAdd }: { onStepAdd: (step: string) => void }) {
  const { t } = useI18n();
  const [isDrafting, setIsDrafting] = useState(false);
  if (isDrafting) {
    return (
      <DraftTextInput
        aria-label={t("plan.newStep")}
        placeholder={t("plan.newStep")}
        onCommit={(step) => {
          onStepAdd(step);
          setIsDrafting(false);
        }}
        onCancel={() => setIsDrafting(false)}
      />
    );
  }
  return (
    <Button variant="ghost" size="sm" className="self-start" onClick={() => setIsDrafting(true)}>
      <Icon icon={Plus} />
      {t("plan.addStep")}
    </Button>
  );
}

interface DeedStepsProps {
  steps: readonly string[];
  tickedSteps: ReadonlySet<string>;
  onTickedChange: (step: string, isTicked: boolean) => void;
  onStepAdd?: (step: string) => void;
}

export function DeedSteps({ steps, tickedSteps, onTickedChange, onStepAdd }: DeedStepsProps) {
  return (
    <Box flow="column" width="fill" className="gap-1 pb-1.5 pl-3 pr-1.5">
      {steps.map((step) => (
        <StepCard
          key={step}
          step={step}
          isTicked={tickedSteps.has(step)}
          onTickedChange={(isTicked) => onTickedChange(step, isTicked)}
        />
      ))}
      {onStepAdd && <NewStepRow onStepAdd={onStepAdd} />}
    </Box>
  );
}
