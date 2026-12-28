import { useState } from "react";
import { FilePlus } from "lucide-react";
import { addSteps, toggleDeedStar, useAgreedCoinUpdate, useMentorEdit, useStoreAssignment } from "../commands/commands";
import { useTable, type Deed, type Reward } from "../data/data";
import { bankPaidDeedFieldsFor } from "../derived/derived";
import { useI18n } from "../i18n/i18n";
import type { Side } from "../rules/rules";
import { useIsMentorView } from "../session/session";
import { itemTableBySide } from "./catalogFields";
import type { CatalogNodeActions, NewItemPlace } from "./catalogTreeActions";
import { useCategoryEditor } from "./CategoryEditorDialog";
import { CreateButton } from "./CreateButton";
import { FormDialog } from "./FormDialog";
import { ItemEditorDialog, type ItemEditorSubject } from "./ItemEditor";
import { useCategoryDeletion } from "./useCategoryDeletion";
import { useDeedsDeletion } from "./useDeedsDeletion";
import { useItemDeletion } from "./useItemDeletion";
import { usePlayerItems } from "./usePlayerItems";

function StepDialog({ deed, onClose }: { deed: Deed | undefined; onClose: () => void }) {
  const { t } = useI18n();
  const deeds = useTable("deeds");
  const isMentorView = useIsMentorView();
  const afterMentorEdit = useMentorEdit();
  const addStep = (subject: Deed, step: string) => {
    addSteps(deeds, subject, [step]);
    if (isMentorView) afterMentorEdit("deeds", subject, subject);
  };
  return (
    <FormDialog
      subject={deed}
      title={t("plan.addStepTitle", { name: deed?.name ?? "" })}
      items={[{ name: "step", label: t("plan.newStep"), validate: true }]}
      submit={t("plan.addStep")}
      onSubmit={(subject, { step }) => addStep(subject, String(step).trim())}
      onClose={onClose}
    />
  );
}

function AssignDialog({ storeDeed, onClose }: { storeDeed: Deed; onClose: () => void }) {
  const { t } = useI18n();
  const assignTo = useStoreAssignment();
  const playerItems = usePlayerItems();
  return (
    <FormDialog
      subject={storeDeed}
      title={t("store.assignTitle", { name: storeDeed.name })}
      items={[{ name: "playerId", type: "select", label: t("achievements.player"), validate: true, props: { items: playerItems } }]}
      submit={t("store.assign")}
      onSubmit={(subject, { playerId }) => assignTo(String(playerId), subject)}
      onClose={onClose}
    />
  );
}

export function useCatalogEditing(side: Side) {
  const { t } = useI18n();
  const table = itemTableBySide[side];
  const [editorSubject, setEditorSubject] = useState<ItemEditorSubject>();
  const [stepDeed, setStepDeed] = useState<Deed>();
  const [assignedDeed, setAssignedDeed] = useState<Deed>();
  const { editCategory, newCategoryButton, categoryEditorDialog } = useCategoryEditor(side);
  const { deleteItem, itemDeletionDialog } = useItemDeletion(table);
  const isMentorView = useIsMentorView();
  const writeAgreedCoin = useAgreedCoinUpdate();
  const { deleteCategory, categoryDeletionDialog } = useCategoryDeletion();
  const { removeDeeds, deedsDeletionDialog } = useDeedsDeletion();
  const deeds = useTable("deeds");
  const defaultsIn = ({ categoryId, ownerId }: NewItemPlace) => {
    const isPlayersDeed = isMentorView && table === "deeds" && ownerId !== undefined;
    return isPlayersDeed ? { categoryId, ...bankPaidDeedFieldsFor(ownerId) } : { categoryId };
  };
  const editItem = (item: Deed | Reward) => {
    if (table === "deeds") writeAgreedCoin(item as Deed);
    setEditorSubject({ purpose: "edit", item });
  };
  const nodeActions: CatalogNodeActions = {
    side,
    editCategory,
    createItemIn: (place) => setEditorSubject({ purpose: "create", defaults: defaultsIn(place) }),
    addStepTo: setStepDeed,
    assign: setAssignedDeed,
    removeItem: deleteItem,
    removeDeeds,
    deleteCategory,
    toggleStar: (deed) => toggleDeedStar(deeds, deed),
  };
  return {
    editItem,
    nodeActions,
    createButtons: (
      <>
        {newCategoryButton}
        <CreateButton icon={FilePlus} label={t(`create.${table}`)} onClick={() => setEditorSubject({ purpose: "create" })} />
      </>
    ),
    editorDialogs: (
      <>
        <ItemEditorDialog table={table} subject={editorSubject} onClose={() => setEditorSubject(undefined)} />
        <StepDialog deed={stepDeed} onClose={() => setStepDeed(undefined)} />
        {assignedDeed && <AssignDialog storeDeed={assignedDeed} onClose={() => setAssignedDeed(undefined)} />}
        {categoryEditorDialog}
        {categoryDeletionDialog}
        {deedsDeletionDialog}
        {itemDeletionDialog}
      </>
    ),
  };
}
