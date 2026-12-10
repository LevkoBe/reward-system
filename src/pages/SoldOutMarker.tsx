import { Ban } from "lucide-react";
import { Icon } from "@levkobe/c7one-dev";
import { TreeNodeRimBadge } from "@levkobe/c7one-dev/graph";
import { useI18n } from "../i18n/i18n";

export function SoldOutMarker() {
  const { t } = useI18n();
  const soldOut = t("earn.soldOut");
  return (
    <TreeNodeRimBadge variant="error" title={soldOut} aria-label={soldOut}>
      <Icon icon={Ban} className="size-3" />
    </TreeNodeRimBadge>
  );
}
