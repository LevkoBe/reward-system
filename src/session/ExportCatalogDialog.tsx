import { downloadJson, Form, Modal } from "@levkobe/c7one-dev";
import { catalogFileOf, exportScopes, fileNameOf, groupBackupOf, useCatalogRows, type ExportScope } from "../catalogFile/catalogFile";
import { useReadEveryTable, type Member } from "../data/data";
import { useI18n } from "../i18n/i18n";
import { useCurrentMember } from "./useCurrentMember";
import { useGroups } from "./useGroups";

function ExportScopeForm({ member, onDone }: { member: Member; onDone: () => void }) {
  const { t } = useI18n();
  const rows = useCatalogRows(member.id);
  const readEveryTable = useReadEveryTable();
  const groupName = useGroups().currentGroup?.name ?? "";
  const scopeItems = exportScopes.map((value) => ({ value, label: t(`catalogFile.exportScope.${value}`) }));
  const download = (scope: ExportScope) => {
    const content = scope === "backup" ? groupBackupOf(readEveryTable()) : catalogFileOf(rows, member, scope === "mine");
    downloadJson(content, fileNameOf(groupName, scope));
    onDone();
  };
  return (
    <Form
      items={[{ name: "scope", type: "select", label: t("catalogFile.scope"), props: { items: scopeItems, defaultValue: "visible" } }]}
      submit={t("catalogFile.download")}
      onSubmit={({ scope }) => download(scope as ExportScope)}
    />
  );
}

export function ExportCatalogDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t } = useI18n();
  const member = useCurrentMember();
  return (
    <Modal open={open && member !== undefined} onOpenChange={(isOpen) => !isOpen && onClose()} title={t("groupMenu.export")}>
      {member && <ExportScopeForm member={member} onDone={onClose} />}
    </Modal>
  );
}
