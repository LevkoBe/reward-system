import { Badge, type Tone } from "@levkobe/c7one-dev";
import type { ItemStatus } from "../derived/derived";
import { useI18n } from "../i18n/i18n";

export const toneByStatus: Record<Exclude<ItemStatus, "public">, Tone> = {
  sponsored: "accent",
  draft: "neutral",
  awaiting: "warning",
  declined: "error",
};

export function StatusTag({ status }: { status: ItemStatus }) {
  const { t } = useI18n();
  if (status === "public") return null;
  return <Badge variant={toneByStatus[status]}>{t(`item.status.${status}`)}</Badge>;
}
