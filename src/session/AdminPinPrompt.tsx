import { Form, Modal } from "@levkobe/c7one-dev";
import { useI18n } from "../i18n/i18n";

interface AdminPinPromptProps {
  adminName: string | undefined;
  adminPin: string;
  onConfirmed: () => void;
  onClose: () => void;
}

export function AdminPinPrompt({ adminName, adminPin, onConfirmed, onClose }: AdminPinPromptProps) {
  const { t } = useI18n();
  return (
    <Modal
      open={adminName !== undefined}
      onOpenChange={(open) => !open && onClose()}
      title={t("pin.title")}
      description={t("pin.description", { name: adminName ?? "" })}
    >
      <Form
        items={[{ name: "pin", type: "password", label: t("pin.label"), validate: true }]}
        submit={t("pin.submit")}
        onSubmit={({ pin }) => (pin === adminPin ? onConfirmed() : { pin: t("pin.wrong") })}
      />
    </Modal>
  );
}
