import { useState } from "react";
import { FolderPlus } from "lucide-react";
import { Modal } from "@levkobe/c7one-dev";
import { NewRecordForm, useRows } from "../data/data";
import { categoryOwnershipFor, nextOrder } from "../derived/derived";
import { useCurrentMember } from "../session/session";
import { useI18n } from "../i18n/i18n";
import type { Side } from "../rules/rules";
import { categoryFields } from "./catalogFields";
import { CatalogRowDialog } from "./CatalogRowDialog";
import { CreateButton } from "./CreateButton";

type CategoryCreation = { purpose: "create"; parentId?: string };

export type CategoryEditorSubject = CategoryCreation | { purpose: "edit"; id: string };

interface NewCategoryFormProps {
  side: Side;
  parentId?: string;
  onSaved?: () => void;
}

export function NewCategoryForm({ side, parentId, onSaved }: NewCategoryFormProps) {
  const categories = useRows("categories");
  const member = useCurrentMember();
  const ownership = member ? categoryOwnershipFor(member) : {};
  return (
    <NewRecordForm
      table="categories"
      fields={categoryFields}
      defaults={{ side, parentId, order: nextOrder(categories), ...ownership }}
      onSaved={onSaved}
    />
  );
}

interface NewCategoryDialogProps {
  side: Side;
  creation: CategoryCreation | undefined;
  onClose: () => void;
}

function NewCategoryDialog({ side, creation, onClose }: NewCategoryDialogProps) {
  const { t } = useI18n();
  const parentId = creation?.parentId;
  return (
    <Modal
      open={creation !== undefined}
      onOpenChange={(open) => !open && onClose()}
      title={parentId ? t("catalog.addSubcategory") : t("catalog.new.categories")}
    >
      <NewCategoryForm side={side} parentId={parentId} onSaved={onClose} />
    </Modal>
  );
}

interface CategoryEditorDialogProps {
  side: Side;
  subject: CategoryEditorSubject | undefined;
  onClose: () => void;
}

function CategoryEditorDialog({ side, subject, onClose }: CategoryEditorDialogProps) {
  return (
    <>
      <NewCategoryDialog side={side} creation={subject?.purpose === "create" ? subject : undefined} onClose={onClose} />
      <CatalogRowDialog
        selectedRow={subject?.purpose === "edit" ? { table: "categories", id: subject.id } : undefined}
        onClose={onClose}
      />
    </>
  );
}

export function useCategoryEditor(side: Side) {
  const { t } = useI18n();
  const [subject, setSubject] = useState<CategoryEditorSubject>();
  return {
    editCategory: setSubject,
    newCategoryButton: (
      <CreateButton icon={FolderPlus} label={t("catalog.new.categories")} onClick={() => setSubject({ purpose: "create" })} />
    ),
    categoryEditorDialog: (
      <CategoryEditorDialog side={side} subject={subject} onClose={() => setSubject(undefined)} />
    ),
  };
}
