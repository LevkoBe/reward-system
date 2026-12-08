import { Tabs } from "@levkobe/c7one-dev";
import { useI18n } from "../i18n/i18n";
import { sides } from "../rules/rules";
import { CatalogEditor } from "./CatalogEditor";

export function CatalogTab() {
  const { t } = useI18n();
  return (
    <Tabs
      className="p-6"
      items={sides.map((side) => ({
        value: side,
        label: t(`choice.side.${side}`),
        content: <CatalogEditor side={side} />,
      }))}
    />
  );
}
