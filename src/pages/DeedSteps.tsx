import { useState } from "react";
import { Plus } from "lucide-react";
import { Box, Button, cn, DraftTextInput, Icon, surfaceClassName } from "@levkobe/c7one-dev";
import { todoItemsOf } from "@levkobe/c7one-dev/todo-list";
import { useI18n } from "../i18n/i18n";
import { LabelledCheckbox } from "./LabelledCheckbox";

interface StepCardProps {
  step: string;
  isTicked: boolean;
  onTickedChange: (isTicked: boolean) => void;
}

function StepCard({ step, isTicked, onTickedChange }: StepCardProps) {
  return (
    <Box
      width="fill"
      data-step-card={isTicked ? "ticked" : "open"}
      className={cn(surfaceClassName(), "px-2 py-1", isTicked && "line-through opacity-60")}
    >
      <LabelledCheckbox label={step} checked={isTicked} onCheckedChange={onTickedChange} />
    </Box>
  );
}

function NewStepRow({ onStepsAdd }: { onStepsAdd: (steps: readonly string[]) => void }) {
  const { t } = useI18n();
  const [isDrafting, setIsDrafting] = useState(false);
  const addAndClose = (steps: readonly string[]) => {
    onStepsAdd(steps);
    setIsDrafting(false);
  };
  if (isDrafting) {
    return (
      <DraftTextInput
        aria-label={t("plan.newStep")}
        placeholder={t("plan.newStep")}
        onCommit={(step) => addAndClose([step])}
        onMultilinePaste={(text) => addAndClose(todoItemsOf(text).map((item) => item.text))}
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
  onStepsAdd?: (steps: readonly string[]) => void;
}

export function DeedSteps({ steps, tickedSteps, onTickedChange, onStepsAdd }: DeedStepsProps) {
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
      {onStepsAdd && <NewStepRow onStepsAdd={onStepsAdd} />}
    </Box>
  );
}
