import { Form, Modal } from "@levkobe/c7one-dev";
import { useRows, type Achievement } from "../data/data";
import { memberName } from "../derived/derived";
import { useI18n } from "../i18n/i18n";

interface GrantDialogProps {
  achievement: Achievement | undefined;
  onGrant: (achievement: Achievement, memberId: string) => void;
  onClose: () => void;
}

export function GrantDialog({ achievement, onGrant, onClose }: GrantDialogProps) {
  const { t } = useI18n();
  const members = useRows("members");
  const profiles = useRows("profiles");
  const playerItems = members
    .filter((member) => member.role === "player")
    .map((member) => ({ value: member.id, label: memberName(member, profiles) }));
  return (
    <Modal
      open={achievement !== undefined}
      onOpenChange={(open) => !open && onClose()}
      title={t("achievements.grantTitle", { name: achievement?.name ?? "" })}
    >
      <Form
        items={[{ name: "memberId", type: "select", label: t("achievements.player"), validate: true, props: { items: playerItems } }]}
        submit={t("achievements.grant")}
        onSubmit={({ memberId }) => {
          if (achievement) onGrant(achievement, String(memberId));
          onClose();
        }}
      />
    </Modal>
  );
}
