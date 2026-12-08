import { Modal, Tabs } from "@levkobe/c7one-dev";
import { NewRecordForm, type Member } from "../data/data";
import { useI18n } from "../i18n/i18n";
import { offerKinds, type OfferKind } from "../rules/rules";
import { useMemberNameById } from "./useMemberNameById";

type OfferField = "amount" | "dueAt" | "note";

const offerFieldsByKind: Record<OfferKind, readonly OfferField[]> = {
  gift: ["amount", "note"],
  trade: ["amount", "note"],
  loan: ["amount", "dueAt", "note"],
  bet: ["amount", "note"],
};

interface OfferDialogProps {
  fromId: string;
  receiver: Member | undefined;
  onClose: () => void;
}

export function OfferDialog({ fromId, receiver, onClose }: OfferDialogProps) {
  const { t } = useI18n();
  const memberNameById = useMemberNameById();
  if (!receiver) return null;
  const items = offerKinds.map((kind) => ({
    value: kind,
    label: t(`choice.kind.${kind}`),
    content: (
      <NewRecordForm
        table="offers"
        fields={offerFieldsByKind[kind]}
        defaults={{ fromId, toId: receiver.id, kind }}
        submit={t(`offers.send.${kind}`)}
        onSaved={onClose}
      />
    ),
  }));
  return (
    <Modal
      open
      onOpenChange={(open) => !open && onClose()}
      title={t("offers.title", { name: memberNameById.get(receiver.id) ?? "" })}
    >
      <Tabs items={items} />
    </Modal>
  );
}
