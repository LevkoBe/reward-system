import { useRef, type RefObject } from "react";
import { Send, Trash2, Undo2 } from "lucide-react";
import { Body, Box, Button, Icon, Modal } from "@levkobe/c7one-dev";
import {
  draftOf,
  now,
  planIfDecided,
  settleDeedPayment,
  usePublicationCommands,
  usePublications,
} from "../commands/commands";
import {
  NewRecordForm,
  RecordEditForm,
  useRows,
  useTable,
  type Achievement,
  type Deed,
  type Member,
  type Reward,
} from "../data/data";
import {
  deedOwnershipFor,
  isMentor,
  isPublic,
  nextOrder,
  ownershipFor,
  type DeedPayment,
  type DeedPaymentKind,
  type ItemStatus,
} from "../derived/derived";
import { useI18n } from "../i18n/i18n";
import { newDeedDefaults, type OwnedItemTable } from "../rules/rules";
import { useCurrentMember } from "../session/session";
import {
  deedFormKindOf,
  newDeedFormKindFor,
  rewardFields,
  useDeedFields,
  type CatalogItemTable,
} from "./catalogFields";
import { PaymentChip } from "./PaymentChip";
import { StatusTag } from "./StatusTag";

type Item = Deed | Reward;

export type ItemEditorSubject =
  | { purpose: "edit"; item: Item }
  | { purpose: "create"; defaults?: Partial<Deed & Reward> };

function isWithdrawable(status: ItemStatus): boolean {
  return status === "awaiting" || status === "sponsored";
}

const hasPublishStepByTable: Record<CatalogItemTable, boolean> = { deeds: false, rewards: true };

const reaskedPaymentKinds: readonly DeedPaymentKind[] = ["bank", "sponsor", "awaiting", "declined"];

function useDeedPayment(deed: Deed): DeedPayment {
  const publications = usePublications();
  return publications.deedPaymentOf(publications.withApprovedFunding([deed])[0]);
}

export function ItemActions({ table, item, onDone }: { table: OwnedItemTable; item: Deed | Reward | Achievement; onDone?: () => void }) {
  const { t } = useI18n();
  const status = usePublications().statusOf(item);
  const { publish, unpublish } = usePublicationCommands(table);
  const writer = useTable(table);
  const remove = () => {
    writer.remove(item.id);
    onDone?.();
  };
  if (status === "public") return null;
  return (
    <Box flow="row" width="fill" className="inline-flex items-center gap-2">
      <StatusTag status={status} />
      <Box flow="row" width="fill" className="inline-flex justify-end gap-2">
        {isWithdrawable(status) ? (
          <Button variant="ghost" onClick={() => unpublish(item)}>
            <Icon icon={Undo2} />
            {t("item.withdraw")}
          </Button>
        ) : (
          <Button variant="secondary" onClick={() => publish(item)}>
            <Icon icon={Send} />
            {t("item.publish")}
          </Button>
        )}
        <Button variant="ghost" tone="error" onClick={remove}>
          <Icon icon={Trash2} />
          {t("item.delete")}
        </Button>
      </Box>
    </Box>
  );
}

type SaveIntent = "save" | "publish";

const itemFormId = "item-editor-form";

interface ItemFormProps {
  subject: ItemEditorSubject;
  member: Member;
  onSaved: (row: Item) => void;
}

interface ActionBarProps {
  table: CatalogItemTable;
  subject: ItemEditorSubject;
  member: Member;
  intent: RefObject<SaveIntent>;
  onDone: () => void;
}

function EditorActionBar({ table, subject, member, intent, onDone }: ActionBarProps) {
  const { t } = useI18n();
  const publications = usePublications();
  const { unpublish } = usePublicationCommands(table);
  const writer = useTable(table);
  const editedItem = subject.purpose === "edit" ? subject.item : undefined;
  const hasPublishStep = hasPublishStepByTable[table];
  const status = editedItem ? publications.statusOf(editedItem) : "draft";
  const isOwnItem = editedItem !== undefined && !isPublic(editedItem);
  const canPublish = hasPublishStep && !isMentor(member) && status !== "awaiting";
  const closeAfter = (action: () => void) => () => {
    action();
    onDone();
  };
  return (
    <Box flow="row" width="fill" data-item-editor-actions="" className="inline-flex items-center gap-2">
      {isOwnItem && (
        <Button type="button" variant="ghost" tone="error" onClick={closeAfter(() => writer.remove(editedItem.id))}>
          <Icon icon={Trash2} />
          {t("item.delete")}
        </Button>
      )}
      <Box flow="row" width="fill" className="inline-flex justify-end gap-2">
        {editedItem && hasPublishStep && isWithdrawable(status) && (
          <Button type="button" variant="ghost" onClick={closeAfter(() => unpublish(editedItem))}>
            <Icon icon={Undo2} />
            {t("item.withdraw")}
          </Button>
        )}
        {canPublish && (
          <Button type="submit" form={itemFormId} onClick={() => (intent.current = "publish")}>
            <Icon icon={Send} />
            {t("item.publish")}
          </Button>
        )}
        <Button type="submit" form={itemFormId} onClick={() => (intent.current = "save")}>
          {editedItem && isPublic(editedItem) && !isMentor(member) ? t("item.saveDraft") : t("item.save")}
        </Button>
      </Box>
    </Box>
  );
}

function useDeedAfterSave() {
  const deeds = useTable("deeds");
  return (savedDeed: Deed, deedBefore: Deed | undefined) => {
    planIfDecided(deeds, savedDeed);
    settleDeedPayment(deeds, savedDeed, deedBefore);
  };
}

function useSaveThenPublish(table: CatalogItemTable, subject: ItemEditorSubject | undefined, intent: RefObject<SaveIntent>, onDone: () => void) {
  const { publish, unpublish } = usePublicationCommands(table);
  const deedAfterSave = useDeedAfterSave();
  const deedRows = useRows("deeds");
  const rowBefore = subject?.purpose === "edit" ? deedRows.find((deed) => deed.id === subject.item.id) : undefined;
  return (row: Item) => {
    if (table === "deeds") deedAfterSave(row as Deed, rowBefore);
    else if (!isPublic(row)) unpublish(row);
    if (intent.current === "publish" && !isPublic(row)) publish({ ...row, stage: "private" });
    onDone();
  };
}

const formParts = { submit: null, formId: itemFormId } as const;

function NewDeedForm({ member, defaults, onSaved }: { member: Member; defaults?: Partial<Deed>; onSaved: (row: Item) => void }) {
  const deeds = useRows("deeds");
  const fields = useDeedFields(newDeedFormKindFor(member));
  const newDeed = {
    repeat: "never",
    list: "plan",
    coin: "bronze",
    ...newDeedDefaults,
    order: nextOrder(deeds),
    archived: false,
    createdAt: now(),
    ...deedOwnershipFor(member),
    ...defaults,
  } as const;
  return <NewRecordForm table="deeds" fields={fields} defaults={newDeed} onSaved={onSaved} {...formParts} />;
}

function DeedEditForm({ deed, onSaved }: { deed: Deed; onSaved: (row: Item) => void }) {
  const fields = useDeedFields(deedFormKindOf(deed));
  return <RecordEditForm table="deeds" id={deed.id} fields={fields} onSaved={onSaved} {...formParts} />;
}

function DeedForm({ subject, member, onSaved }: ItemFormProps) {
  if (subject.purpose === "create") return <NewDeedForm member={member} defaults={subject.defaults} onSaved={onSaved} />;
  return <DeedEditForm deed={subject.item as Deed} onSaved={onSaved} />;
}

function RewardForm({ subject, member, onSaved }: ItemFormProps) {
  const rewards = useRows("rewards");
  if (subject.purpose === "create") {
    const defaults = { cost: 0, coin: "bronze", order: nextOrder(rewards), archived: false, ...ownershipFor(member), ...subject.defaults } as const;
    return <NewRecordForm table="rewards" fields={rewardFields} defaults={defaults} onSaved={onSaved} {...formParts} />;
  }
  const { item } = subject;
  if (isPublic(item) && !isMentor(member))
    return <NewRecordForm table="rewards" fields={rewardFields} defaults={draftOf(item, member.id)} onSaved={onSaved} {...formParts} />;
  return <RecordEditForm table="rewards" id={item.id} fields={rewardFields} onSaved={onSaved} {...formParts} />;
}

const formByTable = { deeds: DeedForm, rewards: RewardForm };

function EditedDeedPayment({ deed }: { deed: Deed }) {
  const { t } = useI18n();
  const payment = useDeedPayment(deed);
  const isReasked = !isPublic(deed) && reaskedPaymentKinds.includes(payment.kind);
  return (
    <Box flow="column" width="fill" className="items-start gap-1">
      <PaymentChip payment={payment} />
      {isReasked && <Body size="sm" muted>{t("item.reaskHint")}</Body>}
    </Box>
  );
}

function EditedRewardStatus({ reward }: { reward: Reward }) {
  return <StatusTag status={usePublications().statusOf(reward)} />;
}

function EditedItemStatus({ table, item }: { table: CatalogItemTable; item: Item }) {
  return table === "deeds" ? <EditedDeedPayment deed={item as Deed} /> : <EditedRewardStatus reward={item as Reward} />;
}

interface ItemEditorDialogProps {
  table: CatalogItemTable;
  subject: ItemEditorSubject | undefined;
  onClose: () => void;
}

export function ItemEditorDialog({ table, subject, onClose }: ItemEditorDialogProps) {
  const { t } = useI18n();
  const member = useCurrentMember();
  const intent = useRef<SaveIntent>("save");
  const finishSave = useSaveThenPublish(table, subject, intent, onClose);
  const ItemForm = formByTable[table];
  const title = subject?.purpose === "edit" ? t(`item.edit.${table}`) : t(`create.${table}`);
  const isReady = subject !== undefined && member !== undefined;
  return (
    <Modal
      open={subject !== undefined}
      onOpenChange={(open) => !open && onClose()}
      title={title}
      maxHeight="90vh"
      footer={isReady ? <EditorActionBar table={table} subject={subject} member={member} intent={intent} onDone={onClose} /> : undefined}
    >
      {isReady && (
        <Box flow="column" width="fill" className="gap-3">
          {subject.purpose === "edit" && <EditedItemStatus table={table} item={subject.item} />}
          <ItemForm subject={subject} member={member} onSaved={finishSave} />
        </Box>
      )}
    </Modal>
  );
}
