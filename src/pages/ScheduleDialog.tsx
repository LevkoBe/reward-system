import { useState } from "react";
import { useLibI18n } from "@levkobe/c7one-dev";
import { cronText, isCronPattern } from "@levkobe/c7one-dev/data";
import { useI18n } from "../i18n/i18n";
import { FormDialog } from "./FormDialog";

interface ScheduleDialogProps {
  placeWithSchedule: ((schedule: string) => void) | undefined;
  onClose: () => void;
}

export function ScheduleDialog({ placeWithSchedule, onClose }: ScheduleDialogProps) {
  const { t, locale } = useI18n();
  const { t: libraryT } = useLibI18n();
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
          description: cronText(pattern, locale) ?? undefined,
          validate: (schedule: string) => !isCronPattern(schedule.trim()) && libraryT("data.invalidCron"),
          props: {
            required: true,
            spellCheck: false,
            autoFocus: true,
            onChange: (event) => setPattern(event.target.value.trim()),
          },
        },
      ]}
      submit={t("schedule.submit")}
      onSubmit={(place, { schedule }) => place(schedule.trim())}
      onClose={() => {
        setPattern("");
        onClose();
      }}
    />
  );
}
