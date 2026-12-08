import { Form, Modal } from "@levkobe/c7one-dev";
import { useI18n } from "../i18n/i18n";
import { useGroupRenaming } from "./useGroupRenaming";

interface RenameGroupDialogProps {
  groupName: string | undefined;
  onClose: () => void;
}

export function RenameGroupDialog({
  groupName,
  onClose,
}: RenameGroupDialogProps) {
  const { t } = useI18n();
  const renameCurrentGroup = useGroupRenaming();
  return (
    <Modal
      open={groupName !== undefined}
      onOpenChange={(open) => !open && onClose()}
      title={t("groupMenu.rename")}
    >
      <Form
        items={[
          {
            name: "name",
            label: t("firstRun.groupName"),
            validate: true,
            props: { defaultValue: groupName },
          },
        ]}
        submit={t("groupMenu.save")}
        onSubmit={({ name }) => {
          renameCurrentGroup(String(name).trim());
          onClose();
        }}
      />
    </Modal>
  );
}
