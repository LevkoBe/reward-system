import { useState } from "react";
import { Body, Form, Modal } from "@levkobe/c7one-dev";
import {
  importCatalog,
  importModes,
  importScopes,
  parseCatalogFile,
  useCatalogRows,
  type CatalogFile,
  type ImportChoice,
  type ImportMode,
  type ImportScope,
} from "../catalogFile/catalogFile";
import { useRows, useTable, type Member } from "../data/data";
import { isMentor } from "../derived/derived";
import { useI18n } from "../i18n/i18n";
import { useCurrentMember } from "./useCurrentMember";

type ImportedCounts = ReturnType<typeof importCatalog>;

function useCatalogImport(member: Member) {
  const rows = { ...useCatalogRows(member.id), orders: useRows("orders") };
  const tables = {
    categories: useTable("categories"),
    deeds: useTable("deeds"),
    rewards: useTable("rewards"),
    achievements: useTable("achievements"),
  };
  return (file: CatalogFile, choice: ImportChoice) => importCatalog(tables, file, rows, member, choice);
}

function ImportForm({ member }: { member: Member }) {
  const { t } = useI18n();
  const runImport = useCatalogImport(member);
  const [imported, setImported] = useState<ImportedCounts>();
  const scopeItems = importScopes.map((value) => ({ value, label: t(`catalogFile.importScope.${value}`) }));
  const modeItems = importModes.map((value) => ({ value, label: t(`catalogFile.importMode.${value}`) }));
  const modeField = { name: "mode", type: "select", label: t("catalogFile.mode"), props: { items: modeItems, defaultValue: "add" } } as const;
  return (
    <>
      {!isMentor(member) && <Body size="sm" muted>{t("catalogFile.importAsDrafts")}</Body>}
      {imported && <Body>{t("catalogFile.imported", imported)}</Body>}
      <Form
        items={[
          { name: "file", type: "file", label: t("catalogFile.file"), validate: true, props: { accept: ".json,application/json" } },
          { name: "scope", type: "select", label: t("catalogFile.scope"), props: { items: scopeItems, defaultValue: "all" } },
          ...(isMentor(member) ? [modeField] : []),
        ]}
        submit={t("catalogFile.import")}
        onSubmit={async ({ file, scope, mode }) => {
          const catalog = parseCatalogFile(await file.text());
          if (!catalog) return { file: t("catalogFile.invalid") };
          setImported(runImport(catalog, { scope: scope as ImportScope, mode: (mode ?? "add") as ImportMode }));
        }}
      />
    </>
  );
}

export function ImportCatalogDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t } = useI18n();
  const member = useCurrentMember();
  return (
    <Modal open={open && member !== undefined} onOpenChange={(isOpen) => !isOpen && onClose()} title={t("groupMenu.import")}>
      {member && <ImportForm member={member} />}
    </Modal>
  );
}
