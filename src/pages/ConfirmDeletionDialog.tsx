import { Trash2 } from "lucide-react";
import { Body, Button, Icon, Modal } from "@levkobe/c7one-dev";

interface ConfirmDeletionDialogProps {
  title: string;
  description: string;
  confirmLabel: string;
  onConfirm?: () => void;
  onClose: () => void;
}

export function ConfirmDeletionDialog({ title, description, confirmLabel, onConfirm, onClose }: ConfirmDeletionDialogProps) {
  const confirmButton = onConfirm && (
    <Button tone="error" onClick={onConfirm}>
      <Icon icon={Trash2} />
      {confirmLabel}
    </Button>
  );
  return (
    <Modal open onOpenChange={(open) => !open && onClose()} title={title} footer={confirmButton}>
      <Body>{description}</Body>
    </Modal>
  );
}
