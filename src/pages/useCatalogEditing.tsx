import { useState } from "react";
import { FilePlus } from "lucide-react";
import { addSteps, toggleDeedStar, useCatalogItemRemoval, useStoreAssignment } from "../commands/commands";
import { useTable, type Deed, type Reward } from "../data/data";
import { useI18n } from "../i18n/i18n";
import type { Side } from "../rules/rules";
import { itemTableBySide } from "./catalogFields";
import type { CatalogNodeActions } from "./catalogTreeActions";
import { useCategoryEditor } from "./CategoryEditorDialog";
import { CreateButton } from "./CreateButton";
import { FormDialog } from "./FormDialog";
import { ItemEditorDialog, type ItemEditorSubject } from "./ItemEditor";
import { useCategoryDeletion } from "./useCategoryDeletion";
import { useDeedsDeletion } from "./useDeedsDeletion";
import { usePlayerItems } from "./usePlayerItems";

function StepDialog({ deed, onClose }: { deed: Deed | undefined; onClose: () => void }) {
  const { t } = useI18n();
  const deeds = useTable("deeds");
  return (
    <FormDialog
      subject={deed}
      title={t("plan.addStepTitle", { name: deed?.name ?? "" })}
      items={[{ name: "step", label: t("plan.newStep"), validate: true }]}
      submit={t("plan.addStep")}
      onSubmit={(subject, { step }) => addSteps(deeds, subject, [String(step).trim()])}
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
  const removeItem = useCatalogItemRemoval(table);
  const { deleteCategory, categoryDeletionDialog } = useCategoryDeletion();
  const { removeDeeds, deedsDeletionDialog } = useDeedsDeletion();
  const deeds = useTable("deeds");
  const nodeActions: CatalogNodeActions = {
    side,
    editCategory,
    createItemIn: (place) => setEditorSubject({ purpose: "create", defaults: place }),
    addStepTo: setStepDeed,
    assign: setAssignedDeed,
    removeItem,
    removeDeeds,
    deleteCategory,
    toggleStar: (sourceDeed) => toggleDeedStar(deeds, sourceDeed),
  };
  return {
    editItem: (item: Deed | Reward) => setEditorSubject({ purpose: "edit", item }),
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
      </>
    ),
  };
}
