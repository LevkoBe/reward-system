import { Archive, ArchiveRestore, Trash2 } from "lucide-react";
import { Box, Button, Icon, Modal } from "@levkobe/c7one-dev";
import { planIfDecided } from "../commands/commands";
import { RecordEditForm, useRows, useTable } from "../data/data";
import { isEmptyCategory } from "../derived/derived";
import { useI18n } from "../i18n/i18n";
import {
  categoryFields,
  rewardFields,
  useDeedFields,
  type CatalogItemTable,
  type CatalogTable,
} from "./catalogFields";

interface RowProps {
  id: string;
  onDone: () => void;
}

function ArchiveButton({
  table,
  id,
  onDone,
}: RowProps & { table: CatalogItemTable }) {
  const { t } = useI18n();
  const deeds = useTable("deeds");
  const rewards = useTable("rewards");
  const rows = useRows(table);
  const isArchived = rows.find((row) => row.id === id)?.archived ?? false;
  const toggleArchived = () => {
    const writer = table === "deeds" ? deeds : rewards;
    writer.update(id, { archived: !isArchived });
    onDone();
  };
  return (
    <Button variant="ghost" onClick={toggleArchived}>
      <Icon icon={isArchived ? ArchiveRestore : Archive} />
      {t(isArchived ? "catalog.restore" : "catalog.archive")}
    </Button>
  );
}

function DeleteCategoryButton({ id, onDone }: RowProps) {
  const { t } = useI18n();
  const categories = useRows("categories");
  const deeds = useRows("deeds");
  const rewards = useRows("rewards");
  const categoryTable = useTable("categories");
  const category = categories.find((row) => row.id === id);
  const canDelete =
    category !== undefined &&
    isEmptyCategory(category, { categories, deeds, rewards });
  const deleteCategory = () => {
    categoryTable.remove(id);
    onDone();
  };
  return (
    <Button
      variant="ghost"
      tone="error"
      disabled={!canDelete}
      title={canDelete ? undefined : t("catalog.deleteHint")}
      onClick={deleteCategory}
    >
      <Icon icon={Trash2} />
      {t("catalog.delete")}
    </Button>
  );
}

function RowEditor({ table, id, onDone }: RowProps & { table: CatalogTable }) {
  const deeds = useTable("deeds");
  const bankDeedFields = useDeedFields("bank");
  if (table === "categories")
    return (
      <>
        <RecordEditForm
          table="categories"
          id={id}
          fields={categoryFields}
          onSaved={onDone}
        />
        <DeleteCategoryButton id={id} onDone={onDone} />
      </>
    );
  return (
    <>
      {table === "deeds" ? (
        <RecordEditForm
          table="deeds"
          id={id}
          fields={bankDeedFields}
          onSaved={(deed) => {
            planIfDecided(deeds, deed);
            onDone();
          }}
        />
      ) : (
        <RecordEditForm
          table="rewards"
          id={id}
          fields={rewardFields}
          onSaved={onDone}
        />
      )}
      <ArchiveButton table={table} id={id} onDone={onDone} />
    </>
  );
}

interface CatalogRowDialogProps {
  selectedRow: { table: CatalogTable; id: string } | undefined;
  onClose: () => void;
}

export function CatalogRowDialog({
  selectedRow,
  onClose,
}: CatalogRowDialogProps) {
  const { t } = useI18n();
  return (
    <Modal
      open={selectedRow !== undefined}
      onOpenChange={(open) => !open && onClose()}
      title={selectedRow && t(`catalog.edit.${selectedRow.table}`)}
      maxHeight="90vh"
      className="overflow-y-auto"
    >
      {selectedRow && (
        <Box flow="column" width="fill" className="gap-2">
          <RowEditor
            table={selectedRow.table}
            id={selectedRow.id}
            onDone={onClose}
          />
        </Box>
      )}
    </Modal>
  );
}
