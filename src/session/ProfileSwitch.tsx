import { useState } from "react";
import { Select } from "@levkobe/c7one-dev";
import { useRows, type Member } from "../data/data";
import { memberName } from "../derived/derived";
import { useI18n } from "../i18n/i18n";
import { AdminPinPrompt } from "./AdminPinPrompt";
import { MemberAvatar } from "./MemberAvatar";
import { useCurrentMember } from "./useCurrentMember";
import { useGroups } from "./useGroups";

export function ProfileSwitch() {
  const { t } = useI18n();
  const members = useRows("members");
  const profiles = useRows("profiles");
  const [settings] = useRows("settings");
  const currentMember = useCurrentMember();
  const { currentGroup, rememberMember } = useGroups();
  const [guardedAdmin, setGuardedAdmin] = useState<Member>();

  const switchTo = (member: Member) =>
    currentGroup && rememberMember(currentGroup.id, member.id);

  const requestSwitch = (memberId: string) => {
    const member = members.find((candidate) => candidate.id === memberId);
    if (!member) return;
    if (member.role === "admin" && settings?.adminPin) setGuardedAdmin(member);
    else switchTo(member);
  };

  const confirmAdmin = () => {
    if (guardedAdmin) switchTo(guardedAdmin);
    setGuardedAdmin(undefined);
  };

  return (
    <>
      <Select
        aria-label={t("header.profile")}
        items={members.map((member) => ({
          value: member.id,
          label: memberName(member, profiles),
          icon: <MemberAvatar member={member} />,
        }))}
        value={currentMember?.id}
        onSelect={requestSwitch}
        width="32-"
      />
      <AdminPinPrompt
        adminName={guardedAdmin && memberName(guardedAdmin, profiles)}
        adminPin={settings?.adminPin ?? ""}
        onConfirmed={confirmAdmin}
        onClose={() => setGuardedAdmin(undefined)}
      />
    </>
  );
}
