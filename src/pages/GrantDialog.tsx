import type { Achievement } from "../data/data";
import { useI18n } from "../i18n/i18n";
import { FormDialog } from "./FormDialog";
import { usePlayerItems } from "./usePlayerItems";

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
  const playerItems = usePlayerItems();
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
