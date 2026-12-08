import { useState } from "react";
import { Body, Code, Form, Modal } from "@levkobe/c7one-dev";
import { inviteMember } from "@levkobe/c7one-dev/data-sheets";
import { useTable, type Member } from "../data/data";
import { useI18n } from "../i18n/i18n";
import { joinLinkOf, useSheetsSource } from "../session/session";

interface InviteDialogProps {
  member: Member | undefined;
  onClose: () => void;
}

export function InviteDialog({ member, onClose }: InviteDialogProps) {
  const { t } = useI18n();
  const source = useSheetsSource();
  const members = useTable("members");
  const [joinLink, setJoinLink] = useState<string>();
  const [failure, setFailure] = useState<string>();

  const close = () => {
    setJoinLink(undefined);
    setFailure(undefined);
    onClose();
  };

  const invite = async (invitedMember: Member, email: string) => {
    if (!source) return;
    members.update(invitedMember.id, { email });
    try {
      await inviteMember(source, email, invitedMember.id);
      setJoinLink(joinLinkOf(await source.sheetIdOnceOpened()));
    } catch (error) {
      setFailure(t("members.inviteFailed", { reason: String(error) }));
    }
  };

  return (
    <Modal
      open={member !== undefined}
      onOpenChange={(open) => !open && close()}
      title={t("members.inviteTitle", { name: member?.name ?? "" })}
      description={t("members.inviteDescription")}
    >
      <Form
        items={[
          {
            name: "email",
            type: "email",
            label: t("field.members.email"),
            validate: true,
            props: { defaultValue: member?.email },
          },
        ]}
        submit={t("members.invite")}
        onSubmit={({ email }) => {
          if (member) void invite(member, String(email).trim());
        }}
      />
      {joinLink && (
        <>
          <Body muted>{t("members.joinLink")}</Body>
          <Code className="text-xs break-all">{joinLink}</Code>
        </>
      )}
      {failure && <Body className="text-error">{failure}</Body>}
    </Modal>
  );
}
