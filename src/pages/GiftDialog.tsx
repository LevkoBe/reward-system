import { Modal } from "@levkobe/c7one-dev";
import { NewRecordForm, type Member } from "../data/data";
import { useI18n } from "../i18n/i18n";
import { useMemberNameById } from "./useMemberNameById";

const giftFields = ["amount", "coin", "note"] as const;

interface GiftDialogProps {
  fromId: string;
  receiver: Member | undefined;
  onClose: () => void;
}

export function GiftDialog({ fromId, receiver, onClose }: GiftDialogProps) {
  const { t } = useI18n();
  const memberNameById = useMemberNameById();
  if (!receiver) return null;
  return (
    <Modal
      open
      onOpenChange={(open) => !open && onClose()}
      title={t("gifts.title", { name: memberNameById.get(receiver.id) ?? "" })}
    >
      <NewRecordForm
        table="gifts"
        fields={giftFields}
        defaults={{ fromId, toId: receiver.id, coin: "bronze" }}
        submit={t("gifts.send")}
        onSaved={onClose}
      />
    </Modal>
  );
}
