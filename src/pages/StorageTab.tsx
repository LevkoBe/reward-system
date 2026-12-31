import { Box, Surface, UsageMeters, useDeviceUsage, type UsageItem } from "@levkobe/c7one-dev";
import { useSheetsUsage, type SheetsSource } from "@levkobe/c7one-dev/data-sheets";
import { useReadEveryTable } from "../data/data";
import { sum } from "../derived/derived";
import { useI18n } from "../i18n/i18n";
import { useSheetsSource } from "../session/session";

function useRecordItems(): UsageItem[] {
  const { t } = useI18n();
  const rowsByTable = useReadEveryTable()();
  const recordCount = sum(Object.values(rowsByTable).map((rows) => rows.length));
  return [
    { id: "records", label: t("storage.records"), used: recordCount, description: t("storage.records.description") },
    { id: "claims", label: t("storage.claims"), used: rowsByTable.claims.length },
  ];
}

function SharedGroupUsage({ source }: { source: SheetsSource }) {
  return <UsageMeters items={[...useSheetsUsage(source), ...useDeviceUsage(["memory"]), ...useRecordItems()]} />;
}

function LocalGroupUsage() {
  return <UsageMeters items={[...useDeviceUsage(["localStorage", "memory"]), ...useRecordItems()]} />;
}

export function StorageTab() {
  const { t } = useI18n();
  const source = useSheetsSource();
  return (
    <Box flow="column" width="fill" className="c7-align p-6">
      <Surface
        elevated
        width="fill<32rem"
        title={t(source ? "storage.shared" : "storage.local")}
        description={t(source ? "storage.shared.description" : "storage.local.description")}
      >
        {source ? <SharedGroupUsage source={source} /> : <LocalGroupUsage />}
      </Surface>
    </Box>
  );
}
