import { Ban } from "lucide-react";
import { useI18n } from "../i18n/i18n";
import { IconRimBadge } from "./IconRimBadge";

export function SoldOutMarker() {
  const { t } = useI18n();
  return <IconRimBadge icon={Ban} label={t("earn.soldOut")} variant="error" />;
}
