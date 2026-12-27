import { Button, Modal } from "@levkobe/c7one-dev";
import { useRows, type Member } from "../data/data";
import { isPublic } from "../derived/derived";
import { useI18n } from "../i18n/i18n";
import { AchievementShowcase } from "./AchievementShowcase";
import { useMemberNameById } from "./useMemberNameById";

interface MemberProfileDialogProps {
  member: Member;
  onOffer?: () => void;
  onClose: () => void;
}

export function MemberProfileDialog({ member, onOffer, onClose }: MemberProfileDialogProps) {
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
        onOffer && (
          <Button onClick={onOffer}>{t("offers.make")}</Button>
        )
      }
    >
      <AchievementShowcase memberId={member.id} achievements={publicAchievements} />
    </Modal>
  );
}
