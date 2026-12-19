import { useState } from "react";
import { Mail, Pencil, RotateCcw } from "lucide-react";
import { Body, Box, Button, Icon, Modal, Surface } from "@levkobe/c7one-dev";
import { useMemberRestart } from "../commands/commands";
import type { RecordAction } from "@levkobe/c7one-dev/data";
import {
  NewRecordForm,
  RecordEditForm,
  RecordTable,
  useRows,
  useTable,
  type Member,
} from "../data/data";
import { memberName } from "../derived/derived";
import { useI18n } from "../i18n/i18n";
import { useSheetsSource } from "../session/session";
import { InviteDialog } from "./InviteDialog";

function RestartMemberDialog({ member, onClose }: { member: Member | undefined; onClose: () => void }) {
  const { t } = useI18n();
  const restart = useMemberRestart();
  const profiles = useRows("profiles");
  const [failure, setFailure] = useState<string>();
  const name = member ? memberName(member, profiles) : "";
  const close = () => {
    setFailure(undefined);
    onClose();
  };
  const confirm = async () => {
    if (!member) return;
    try {
      await restart(member);
      close();
    } catch (error) {
      setFailure(t("members.inviteFailed", { reason: String(error) }));
    }
  };
  const confirmButton = (
    <Button tone="error" onClick={() => void confirm()}>
      <Icon icon={RotateCcw} />
      {t("members.restart")}
    </Button>
  );
  return (
    <Modal open={member !== undefined} onOpenChange={(open) => !open && close()} title={t("members.restartTitle", { name })} footer={confirmButton}>
      <Body>{t("members.restartDescription", { name })}</Body>
      {failure && <Body className="text-error">{failure}</Body>}
    </Modal>
  );
}

const localMemberFields = ["name", "role"] as const;
const sharedMemberFields = ["name", "role", "email"] as const;

export function MembersTab() {
  const { t } = useI18n();
  const profiles = useTable("profiles");
  const isShared = useSheetsSource() !== undefined;
  const memberFields = isShared ? sharedMemberFields : localMemberFields;
  const [editedMember, setEditedMember] = useState<Member>();
  const [invitedMember, setInvitedMember] = useState<Member>();
  const [restartedMember, setRestartedMember] = useState<Member>();
  const edit: RecordAction<Member> = {
    label: t("members.edit"),
    icon: Pencil,
    run: setEditedMember,
  };
  const invite: RecordAction<Member> = {
    label: t("members.invite"),
    icon: Mail,
    run: setInvitedMember,
  };
  const restart: RecordAction<Member> = {
    label: t("members.restart"),
    icon: RotateCcw,
    tone: "error",
    run: setRestartedMember,
  };
  const closeEditor = () => setEditedMember(undefined);

  return (
    <Box flow="column" width="fill" className="gap-4 p-6">
      <Surface elevated title={t("admin.members")}>
        <RecordTable
          table="members"
          columns={memberFields}
          sort={{ by: "name", direction: "asc" }}
          actions={isShared ? [edit, invite, restart] : [edit, restart]}
        />
      </Surface>
      <Surface elevated width="fill<28rem" title={t("members.new")}>
        <NewRecordForm
          table="members"
          fields={memberFields}
          defaults={{ role: "player" }}
          onSaved={(member) => profiles.insert({ memberId: member.id })}
        />
      </Surface>
      <Modal
        open={editedMember !== undefined}
        onOpenChange={(open) => !open && closeEditor()}
        title={t("members.edit")}
      >
        {editedMember && (
          <RecordEditForm
            table="members"
            id={editedMember.id}
            fields={memberFields}
            onSaved={closeEditor}
          />
        )}
      </Modal>
      <RestartMemberDialog member={restartedMember} onClose={() => setRestartedMember(undefined)} />
      <InviteDialog
        member={invitedMember}
        onClose={() => setInvitedMember(undefined)}
      />
    </Box>
  );
}
