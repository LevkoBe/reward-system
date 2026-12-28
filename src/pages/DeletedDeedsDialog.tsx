import { useMemo, useState } from "react";
import { ArchiveRestore } from "lucide-react";
import { Body, Box, Button, Heading, Icon, Modal } from "@levkobe/c7one-dev";
import { useDeedRestoration, useEarnRecords } from "../commands/commands";
import { useRows } from "../data/data";
import { deletedDeedsByOwnerId, type DeletedDeed } from "../derived/derived";
import { useI18n } from "../i18n/i18n";
import { CreateButton } from "./CreateButton";
import { LabelledCheckbox } from "./LabelledCheckbox";
import { useCategoryPathText } from "./useCategoryPathText";
import { useIdSet } from "./useIdSet";
import { useMemberNameById } from "./useMemberNameById";

interface DeletedDeedsDialogProps {
  deletedByOwnerId: ReadonlyMap<string, readonly DeletedDeed[]>;
  onClose: () => void;
}

function completedIdsOf(deletedByOwnerId: DeletedDeedsDialogProps["deletedByOwnerId"]): string[] {
  const deletedDeeds = [...deletedByOwnerId.values()].flat();
  return deletedDeeds.filter(({ completions }) => completions > 0).map(({ deed }) => deed.id);
}

function DeletedDeedsDialog({ deletedByOwnerId, onClose }: DeletedDeedsDialogProps) {
  const { t, tn } = useI18n();
  const restoreDeeds = useDeedRestoration();
  const nameById = useMemberNameById();
  const categoryPathTextOf = useCategoryPathText();
  const [restoredIds, setRestored] = useIdSet(() => completedIdsOf(deletedByOwnerId));
  const restoreButton = (
    <Button
      disabled={restoredIds.size === 0}
      onClick={() => {
        restoreDeeds(restoredIds);
        onClose();
      }}
    >
      <Icon icon={ArchiveRestore} />
      {t("deletedDeeds.restore", { deeds: tn("store.deeds", restoredIds.size) })}
    </Button>
  );
  return (
    <Modal open onOpenChange={(open) => !open && onClose()} title={t("deletedDeeds.title")} description={t("deletedDeeds.description")} maxHeight="90vh" footer={restoreButton}>
      <Box flow="column" width="fill" className="gap-5">
        {[...deletedByOwnerId].map(([ownerId, deletedDeeds]) => (
          <Box key={ownerId} flow="column" width="fill" className="gap-2">
            <Heading level={5}>{nameById.get(ownerId)}</Heading>
            {deletedDeeds.map(({ deed, completions }) => (
              <Box key={deed.id} flow="column" width="fill" data-deleted-deed={deed.id}>
                <LabelledCheckbox label={deed.name} checked={restoredIds.has(deed.id)} onCheckedChange={(isRestored) => setRestored(deed.id, isRestored)} />
                <Body size="sm" muted>
                  {t("deletedDeeds.details", { category: categoryPathTextOf(deed), count: completions })}
                </Body>
              </Box>
            ))}
          </Box>
        ))}
      </Box>
    </Modal>
  );
}

export function DeletedDeedsButton() {
  const { t } = useI18n();
  const deeds = useRows("deeds");
  const records = useEarnRecords();
  const nameById = useMemberNameById();
  const deletedByOwnerId = useMemo(() => deletedDeedsByOwnerId(deeds, nameById.keys(), records), [deeds, nameById, records]);
  const [isOpen, setIsOpen] = useState(false);
  const deletedCount = [...deletedByOwnerId.values()].flat().length;
  if (deletedCount === 0) return null;
  return (
    <>
      <CreateButton icon={ArchiveRestore} label={t("deletedDeeds.open", { count: deletedCount })} onClick={() => setIsOpen(true)} />
      {isOpen && <DeletedDeedsDialog deletedByOwnerId={deletedByOwnerId} onClose={() => setIsOpen(false)} />}
    </>
  );
}
