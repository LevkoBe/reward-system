import { Badge, type Tone } from "@levkobe/c7one-dev";
import type { SourceStatus } from "@levkobe/c7one-dev/data";
import { useDataStatus } from "../data/data";
import { useI18n } from "../i18n/i18n";

const toneByStatus: Record<SourceStatus, Tone> = {
  ready: "success",
  syncing: "neutral",
  offline: "warning",
  "signed-out": "warning",
  error: "error",
  missing: "error",
};

export function SyncStatus() {
  const { t } = useI18n();
  const status = useDataStatus();
  return <Badge variant={toneByStatus[status]}>{t(`sync.${status}`)}</Badge>;
}
