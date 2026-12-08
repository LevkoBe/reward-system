import { useState } from "react";
import { Mail, Pencil } from "lucide-react";
import { Box, Modal, Surface } from "@levkobe/c7one-dev";
import type { RecordAction } from "@levkobe/c7one-dev/data";
import {
  NewRecordForm,
  RecordEditForm,
  RecordTable,
  useTable,
  type Member,
} from "../data/data";
import { useI18n } from "../i18n/i18n";
import { useSheetsSource } from "../session/session";
import { InviteDialog } from "./InviteDialog";

const localMemberFields = ["name", "role"] as const;
const sharedMemberFields = ["name", "role", "email"] as const;

export function MembersTab() {
  const { t } = useI18n();
  const profiles = useTable("profiles");
  const isShared = useSheetsSource() !== undefined;
  const memberFields = isShared ? sharedMemberFields : localMemberFields;
  const [editedMember, setEditedMember] = useState<Member>();
  const [invitedMember, setInvitedMember] = useState<Member>();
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
  const closeEditor = () => setEditedMember(undefined);

  return (
    <Box flow="column" width="fill" className="gap-4 p-6">
      <Surface elevated title={t("admin.members")}>
        <RecordTable
          table="members"
          columns={memberFields}
          sort={{ by: "name", direction: "asc" }}
          actions={isShared ? [edit, invite] : [edit]}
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
      <InviteDialog
        member={invitedMember}
        onClose={() => setInvitedMember(undefined)}
      />
    </Box>
  );
}
