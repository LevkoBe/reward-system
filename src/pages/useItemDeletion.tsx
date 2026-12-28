import { useState } from "react";
import { useCatalogItemRemoval } from "../commands/commands";
import type { Deed, Reward } from "../data/data";
import { useI18n } from "../i18n/i18n";
import { useCurrentMember } from "../session/session";
import type { CatalogItemTable } from "./catalogFields";
import { ConfirmDeletionDialog } from "./ConfirmDeletionDialog";
import { useMemberNameById } from "./useMemberNameById";

export function useItemDeletion(table: CatalogItemTable) {
  const { t } = useI18n();
  const member = useCurrentMember();
  const nameById = useMemberNameById();
  const removeItem = useCatalogItemRemoval(table);
  const [itemToConfirm, setItemToConfirm] = useState<Deed | Reward>();
  const deleteItem = (item: Deed | Reward) => {
    const isOfAnotherMember = item.ownerId !== undefined && item.ownerId !== member?.id;
    if (isOfAnotherMember) setItemToConfirm(item);
    else removeItem(item);
  };
  const itemDeletionDialog = itemToConfirm && (
    <ConfirmDeletionDialog
      title={t("catalog.deleteTitle", { name: itemToConfirm.name })}
      description={t("item.deleteFromPlayer", { name: nameById.get(itemToConfirm.ownerId ?? "") ?? "" })}
      confirmLabel={t("item.delete")}
      onConfirm={() => {
        removeItem(itemToConfirm);
        setItemToConfirm(undefined);
      }}
      onClose={() => setItemToConfirm(undefined)}
    />
  );
  return { deleteItem, itemDeletionDialog };
}
