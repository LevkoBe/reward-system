import { useState } from "react";
import { useCategoryTreeRemoval } from "../commands/commands";
import type { Deed } from "../data/data";
import { isPublic } from "../derived/derived";
import { useI18n } from "../i18n/i18n";
import { ConfirmDeletionDialog } from "./ConfirmDeletionDialog";

interface DeedsToDelete {
  title: string;
  deeds: readonly Deed[];
}

export function useDeedsDeletion() {
  const { t, tn } = useI18n();
  const removeCategoryTree = useCategoryTreeRemoval();
  const [toConfirm, setToConfirm] = useState<DeedsToDelete>();
  const removeDeeds = (title: string, deeds: readonly Deed[]) => {
    const commonDeeds = deeds.filter(isPublic);
    if (commonDeeds.length > 0) setToConfirm({ title, deeds: commonDeeds });
  };
  const deedsDeletionDialog = toConfirm && (
    <ConfirmDeletionDialog
      title={t("catalog.deleteTitle", { name: toConfirm.title })}
      description={t("store.deleteSectionDescription", { deeds: tn("store.deeds", toConfirm.deeds.length) })}
      confirmLabel={t("store.deleteSection")}
      onConfirm={() => {
        removeCategoryTree({ categoryIds: [], deeds: toConfirm.deeds, rewards: [] });
        setToConfirm(undefined);
      }}
      onClose={() => setToConfirm(undefined)}
    />
  );
  return { removeDeeds, deedsDeletionDialog };
}
