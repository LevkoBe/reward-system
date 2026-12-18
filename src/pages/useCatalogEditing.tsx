import { useState } from "react";
import { FilePlus } from "lucide-react";
import type { Deed, Reward } from "../data/data";
import { useI18n } from "../i18n/i18n";
import type { Side } from "../rules/rules";
import { itemTableBySide } from "./catalogFields";
import { useCategoryEditor } from "./CategoryEditorDialog";
import { CreateButton } from "./CreateButton";
import { ItemEditorDialog, type ItemEditorSubject } from "./ItemEditor";

export function useCatalogEditing(side: Side) {
  const { t } = useI18n();
  const table = itemTableBySide[side];
  const [editorSubject, setEditorSubject] = useState<ItemEditorSubject>();
  const { editCategory, newCategoryButton, categoryEditorDialog } = useCategoryEditor(side);
  return {
    editItem: (item: Deed | Reward) => setEditorSubject({ purpose: "edit", item }),
    editCategory,
    createButtons: (
      <>
        {newCategoryButton}
        <CreateButton icon={FilePlus} label={t(`create.${table}`)} onClick={() => setEditorSubject({ purpose: "create" })} />
      </>
    ),
    editorDialogs: (
      <>
        <ItemEditorDialog table={table} subject={editorSubject} onClose={() => setEditorSubject(undefined)} />
        {categoryEditorDialog}
      </>
    ),
  };
}
