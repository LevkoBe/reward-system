import { Box, Button, Modal } from "@levkobe/c7one-dev";
import { useI18n } from "../i18n/i18n";
import type { GroupKind } from "./deviceData";

interface DeleteGroupDialogProps {
  groupName: string | undefined;
  groupKind: GroupKind;
  onConfirmed: () => void;
  onClose: () => void;
}

export function DeleteGroupDialog({
  groupName,
  groupKind,
  onConfirmed,
  onClose,
}: DeleteGroupDialogProps) {
  const { t } = useI18n();
  return (
    <Modal
      open={groupName !== undefined}
      onOpenChange={(open) => !open && onClose()}
      title={t("groupMenu.deleteTitle", { name: groupName ?? "" })}
      description={t(`groupMenu.deleteDescription.${groupKind}`)}
    >
      <Box flow="row" width="fill" className="justify-end gap-2">
        <Button variant="ghost" onClick={onClose}>
          {t("groupMenu.cancel")}
        </Button>
        <Button tone="error" onClick={onConfirmed}>
          {t("groupMenu.delete")}
        </Button>
      </Box>
    </Modal>
  );
}
