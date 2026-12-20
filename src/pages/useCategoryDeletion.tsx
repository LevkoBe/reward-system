import { useState } from "react";
import { Trash2 } from "lucide-react";
import { Body, Button, Icon, Modal } from "@levkobe/c7one-dev";
import { useCategoryTreeRemoval } from "../commands/commands";
import { useRows } from "../data/data";
import { categoryTreeContent, isEmptyTree, type CategoryTreeContent } from "../derived/derived";
import { useI18n } from "../i18n/i18n";

interface DeleteCategoryDialogProps {
  content: CategoryTreeContent;
  onConfirm: () => void;
  onClose: () => void;
}

function DeleteCategoryDialog({ content, onConfirm, onClose }: DeleteCategoryDialogProps) {
  const { t, tn } = useI18n();
  const categories = useRows("categories");
  const name = categories.find((category) => category.id === content.categoryIds[0])?.name ?? "";
  const subcategories = tn("catalog.subcategories", content.categoryIds.length - 1);
  const items = tn("catalog.items", content.deeds.length + content.rewards.length);
  const confirmButton = (
    <Button tone="error" onClick={onConfirm}>
      <Icon icon={Trash2} />
      {t("catalog.delete")}
    </Button>
  );
  return (
    <Modal open onOpenChange={(open) => !open && onClose()} title={t("catalog.deleteTitle", { name })} footer={confirmButton}>
      <Body>{t("catalog.deleteDescription", { subcategories, items })}</Body>
    </Modal>
  );
}

export function useCategoryDeletion(onDeleted?: () => void) {
  const categories = useRows("categories");
  const deeds = useRows("deeds");
  const rewards = useRows("rewards");
  const removeCategoryTree = useCategoryTreeRemoval();
  const [contentToConfirm, setContentToConfirm] = useState<CategoryTreeContent>();
  const remove = (content: CategoryTreeContent) => {
    removeCategoryTree(content);
    setContentToConfirm(undefined);
    onDeleted?.();
  };
  const deleteCategory = (categoryId: string) => {
    const content = categoryTreeContent({ categories, deeds, rewards }, categoryId);
    if (isEmptyTree(content)) remove(content);
    else setContentToConfirm(content);
  };
  const categoryDeletionDialog = contentToConfirm && (
    <DeleteCategoryDialog
      content={contentToConfirm}
      onConfirm={() => remove(contentToConfirm)}
      onClose={() => setContentToConfirm(undefined)}
    />
  );
  return { deleteCategory, categoryDeletionDialog };
}
