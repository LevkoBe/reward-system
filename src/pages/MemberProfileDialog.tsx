import { Button, Modal } from "@levkobe/c7one-dev";
import { useRows, type Member } from "../data/data";
import { isPublic } from "../derived/derived";
import { useI18n } from "../i18n/i18n";
import { AchievementShowcase } from "./AchievementShowcase";
import { useMemberNameById } from "./useMemberNameById";

interface MemberProfileDialogProps {
  member: Member;
  onGift?: () => void;
  onClose: () => void;
}

export function MemberProfileDialog({ member, onGift, onClose }: MemberProfileDialogProps) {
  const { t } = useI18n();
  const memberNameById = useMemberNameById();
  const publicAchievements = useRows("achievements").filter(isPublic);
  return (
    <Modal
      open
      onOpenChange={(open) => !open && onClose()}
      title={memberNameById.get(member.id) ?? ""}
      description={t("profile.achievements")}
      footer={
        onGift && (
          <Button onClick={onGift}>{t("gifts.make")}</Button>
        )
      }
    >
      <AchievementShowcase memberId={member.id} achievements={publicAchievements} />
    </Modal>
  );
}
