import { Form, Modal } from "@levkobe/c7one-dev";
import type { Claim } from "../data/data";
import { useI18n } from "../i18n/i18n";

interface QuestionPromptProps {
  questionedClaim: Claim | undefined;
  onSend: (questionedClaim: Claim, note: string) => void;
  onClose: () => void;
}

export function QuestionPrompt({ questionedClaim, onSend, onClose }: QuestionPromptProps) {
  const { t } = useI18n();
  return (
    <Modal open={questionedClaim !== undefined} onOpenChange={(open) => !open && onClose()} title={t("admin.questionTitle")}>
      <Form
        items={[{ name: "note", type: "textarea", label: t("admin.questionNote"), validate: true }]}
        submit={t("admin.send")}
        onSubmit={({ note }) => {
          if (questionedClaim) onSend(questionedClaim, note);
          onClose();
        }}
      />
    </Modal>
  );
}
