import { useId } from "react";
import { Box, Checkbox, cn, surfaceClassName } from "@levkobe/c7one-dev";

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

interface DeedStepsProps {
  steps: readonly string[];
  tickedSteps: ReadonlySet<string>;
  onTickedChange: (step: string, isTicked: boolean) => void;
}

export function DeedSteps({ steps, tickedSteps, onTickedChange }: DeedStepsProps) {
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
    </Box>
  );
}
