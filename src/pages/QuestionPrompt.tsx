import type { Claim } from "../data/data";
import { useI18n } from "../i18n/i18n";
import { FormDialog } from "./FormDialog";

interface QuestionPromptProps {
  questionedClaim: Claim | undefined;
  onSend: (questionedClaim: Claim, note: string) => void;
  onClose: () => void;
}

export function QuestionPrompt({
  questionedClaim,
  onSend,
  onClose,
}: QuestionPromptProps) {
  const { t } = useI18n();
  return (
    <FormDialog
      subject={questionedClaim}
      title={t("admin.questionTitle")}
      items={[
        {
          name: "note",
          type: "textarea",
          label: t("admin.questionNote"),
          validate: true,
        },
      ]}
      submit={t("admin.send")}
      onSubmit={(claim, { note }) => onSend(claim, note)}
      onClose={onClose}
    />
  );
}
