import { useState } from "react";
import { Cloud, Download, EllipsisVertical, Pencil, Plus, Trash2, Upload } from "lucide-react";
import { Button, DropdownMenu, Icon, Select, Toast, type TransferMode } from "@levkobe/c7one-dev";
import { useI18n } from "../i18n/i18n";
import { DeleteGroupDialog } from "./DeleteGroupDialog";
import { deleteScopeOf } from "./deviceData";
import { canShareGroups, useSheetsSource } from "./groupSource";
import { GroupTransferDialog } from "./GroupTransfer";
import { RenameGroupDialog } from "./RenameGroupDialog";
import { useStartNewGroup } from "./sessionContext";
import { useCurrentMember } from "./useCurrentMember";
import { useGroups } from "./useGroups";
import { useIsAdminDevice } from "./useIsAdminDevice";

type GroupDialog = "rename" | "delete";

export function GroupSwitch() {
  const { t } = useI18n();
  const { groups, currentGroup, openGroup, removeGroup } = useGroups();
  const startNewGroup = useStartNewGroup();
  const member = useCurrentMember();
  const [openDialog, setOpenDialog] = useState<GroupDialog>();
  const [transferMode, setTransferMode] = useState<TransferMode>();
  const [hasDeleteFailed, setHasDeleteFailed] = useState(false);
  const sheetsSource = useSheetsSource();
  const deleteScope = deleteScopeOf(currentGroup?.kind ?? "local", useIsAdminDevice());
  const closeDialog = () => setOpenDialog(undefined);
  const groupItems = [...groups]
    .sort((first, second) => first.name.localeCompare(second.name))
    .map((group) => ({ value: group.id, label: group.name }));
  const groupNameIn = (dialog: GroupDialog) =>
    openDialog === dialog ? currentGroup?.name : undefined;

  const deleteCurrentGroup = () => {
    closeDialog();
    if (!currentGroup) return;
    if (deleteScope === "everyone") sheetsSource?.deleteSpreadsheet().catch(() => setHasDeleteFailed(true));
    else removeGroup(currentGroup);
  };

  return (
    <>
      <Select
        aria-label={t("header.group")}
        items={groupItems}
        value={currentGroup?.id}
        onSelect={openGroup}
        width="48-"
      />
      <DropdownMenu
        trigger={
          <Button
            variant="ghost"
            size="sm"
            title={t("header.groupMenu")}
            aria-label={t("header.groupMenu")}
          >
            <Icon icon={EllipsisVertical} />
          </Button>
        }
        items={[
          {
            label: t("header.newGroup"),
            icon: Plus,
            onSelect: () => startNewGroup("local"),
          },
          ...(canShareGroups
            ? [
                {
                  label: t("header.newSharedGroup"),
                  icon: Cloud,
                  onSelect: () => startNewGroup("shared"),
                },
              ]
            : []),
          {
            label: t("groupMenu.rename"),
            icon: Pencil,
            onSelect: () => setOpenDialog("rename"),
          },
          {
            label: t("transfer.export"),
            icon: Download,
            onSelect: () => setTransferMode("export"),
          },
          {
            label: t("transfer.import"),
            icon: Upload,
            onSelect: () => setTransferMode("import"),
          },
          {
            label: t(`groupMenu.deleteButton.${deleteScope}`),
            icon: Trash2,
            tone: "error",
            onSelect: () => setOpenDialog("delete"),
          },
        ]}
      />
      <RenameGroupDialog
        groupName={groupNameIn("rename")}
        onClose={closeDialog}
      />
      {member && (
        <GroupTransferDialog member={member} mode={transferMode} onClose={() => setTransferMode(undefined)} />
      )}
      <DeleteGroupDialog
        groupName={groupNameIn("delete")}
        scope={deleteScope}
        onConfirmed={deleteCurrentGroup}
        onClose={closeDialog}
      />
      <Toast
        variant="error"
        open={hasDeleteFailed}
        onOpenChange={setHasDeleteFailed}
        title={t("groupMenu.deleteFailedTitle")}
        description={t("groupMenu.deleteFailed")}
      />
    </>
  );
}
