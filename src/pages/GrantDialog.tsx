import { useRows, type Achievement } from "../data/data";
import { memberName } from "../derived/derived";
import { useI18n } from "../i18n/i18n";
import { FormDialog } from "./FormDialog";

interface GrantDialogProps {
  achievement: Achievement | undefined;
  onGrant: (achievement: Achievement, memberId: string) => void;
  onClose: () => void;
}

export function GrantDialog({
  achievement,
  onGrant,
  onClose,
}: GrantDialogProps) {
  const { t } = useI18n();
  const members = useRows("members");
  const profiles = useRows("profiles");
  const playerItems = members
    .filter((member) => member.role === "player")
    .map((member) => ({
      value: member.id,
      label: memberName(member, profiles),
    }));
  return (
    <FormDialog
      subject={achievement}
      title={t("achievements.grantTitle", { name: achievement?.name ?? "" })}
      items={[
        {
          name: "memberId",
          type: "select",
          label: t("achievements.player"),
          validate: true,
          props: { items: playerItems },
        },
      ]}
      submit={t("achievements.grant")}
      onSubmit={(granted, { memberId }) => onGrant(granted, String(memberId))}
      onClose={onClose}
    />
  );
}
