import { useState } from "react";
import { useLibI18n } from "@levkobe/c7one-dev";
import { cronExample, cronText, cronTextProblem, fullCronPattern } from "@levkobe/c7one-dev/data";
import { scheduleParts } from "../data/data";
import { useI18n } from "../i18n/i18n";
import { FormDialog } from "./FormDialog";

interface ScheduleDialogProps {
  placeWithSchedule: ((schedule: string) => void) | undefined;
  onClose: () => void;
}

export function ScheduleDialog({ placeWithSchedule, onClose }: ScheduleDialogProps) {
  const { t } = useI18n();
  const libI18n = useLibI18n();
  const [pattern, setPattern] = useState("");
  return (
    <FormDialog
      subject={placeWithSchedule}
      title={t("schedule.title")}
      description={t("schedule.hint")}
      items={[
        {
          name: "schedule",
          type: "text",
          label: t("field.deeds.schedule"),
          description: cronText(pattern, libI18n, scheduleParts) ?? undefined,
          validate: (text: string) => cronTextProblem(text, scheduleParts, libI18n),
          props: {
            required: true,
            placeholder: cronExample(scheduleParts),
            spellCheck: false,
            autoFocus: true,
            onChange: (event) => setPattern(fullCronPattern(event.target.value, scheduleParts) ?? ""),
          },
        },
      ]}
      submit={t("schedule.submit")}
      onSubmit={(place) => place(pattern)}
      onClose={() => {
        setPattern("");
        onClose();
      }}
    />
  );
}
