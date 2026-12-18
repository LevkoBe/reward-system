import { Palette } from "lucide-react";
import { Select } from "@levkobe/c7one-dev";
import { useI18n } from "../i18n/i18n";
import { colorBys, type ColorBy } from "../rules/rules";

export function ColorBySelect({ colorBy, onColorByChange }: { colorBy: ColorBy; onColorByChange: (colorBy: ColorBy) => void }) {
  const { t } = useI18n();
  const colorByItems = colorBys.map((value) => ({ value, label: t(`choice.colorBy.${value}`) }));
  return (
    <Select
      aria-label={t("filter.colorBy")}
      icon={Palette}
      items={colorByItems}
      value={colorBy}
      onSelect={(value) => onColorByChange(value as ColorBy)}
      width="40-"
    />
  );
}
