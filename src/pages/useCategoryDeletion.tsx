import { useState } from "react";
import { useCategoryTreeRemoval, usePublications } from "../commands/commands";
import { useRows } from "../data/data";
import { categoryTreeDeletionBy, isOneEmptyCategory, isPublic, removesNothing, type CategoryTreeContent, type CategoryTreeDeletion } from "../derived/derived";
import { useI18n } from "../i18n/i18n";
import { useCurrentMember } from "../session/session";
import { ConfirmDeletionDialog } from "./ConfirmDeletionDialog";

interface CategoryDeletion extends CategoryTreeDeletion {
  categoryName: string;
}

interface DeleteCategoryDialogProps {
  deletion: CategoryDeletion;
  onConfirm: () => void;
  onClose: () => void;
}

function useDeletionDescription({ removed, keptItemCount, keptCategoryCount }: CategoryTreeDeletion): string {
  const { t, tn } = useI18n();
  const removedText = t("catalog.deleteDescription", {
    categories: tn("catalog.categories", removed.categoryIds.length),
    items: tn("catalog.items", removed.deeds.length + removed.rewards.length),
  });
  const keptText = t("catalog.deleteKeeps", {
    categories: tn("catalog.categories", keptCategoryCount),
    items: tn("catalog.items", keptItemCount),
  });
  return [...(removesNothing(removed) ? [] : [removedText]), ...(keptCategoryCount > 0 ? [keptText] : [])].join(" ");
}

function DeleteCategoryDialog({ deletion, onConfirm, onClose }: DeleteCategoryDialogProps) {
  const { t } = useI18n();
  return (
    <ConfirmDeletionDialog
      title={t("catalog.deleteTitle", { name: deletion.categoryName })}
      description={useDeletionDescription(deletion)}
      confirmLabel={t(deletion.keptCategoryCount > 0 ? "item.delete" : "catalog.delete")}
      onConfirm={removesNothing(deletion.removed) ? undefined : onConfirm}
      onClose={onClose}
    />
  );
}

export function useCategoryDeletion(onDeleted?: () => void) {
  const member = useCurrentMember();
  const publications = usePublications();
  const categories = useRows("categories");
  const deeds = useRows("deeds");
  const rewards = useRows("rewards");
  const removeCategoryTree = useCategoryTreeRemoval();
  const [deletionToConfirm, setDeletionToConfirm] = useState<CategoryDeletion>();
  const remove = (content: CategoryTreeContent) => {
    removeCategoryTree(content);
    setDeletionToConfirm(undefined);
    onDeleted?.();
  };
  const deleteCategory = (categoryId: string) => {
    if (!member) return;
    const listedRewards = rewards.filter((reward) => isPublic(reward) || !publications.wasEverApproved(reward));
    const deletion = categoryTreeDeletionBy(member, { categories, deeds, rewards: listedRewards }, categoryId);
    const categoryName = categories.find((category) => category.id === categoryId)?.name ?? "";
    if (isOneEmptyCategory(deletion)) remove(deletion.removed);
    else setDeletionToConfirm({ ...deletion, categoryName });
  };
  const categoryDeletionDialog = deletionToConfirm && (
    <DeleteCategoryDialog
      deletion={deletionToConfirm}
      onConfirm={() => remove(deletionToConfirm.removed)}
      onClose={() => setDeletionToConfirm(undefined)}
    />
  );
  return { deleteCategory, categoryDeletionDialog };
}
