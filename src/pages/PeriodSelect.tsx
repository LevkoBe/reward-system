import { Select } from "@levkobe/c7one-dev";
import { useI18n } from "../i18n/i18n";
import { reportPeriods, type ReportPeriod } from "../rules/rules";

interface PeriodSelectProps {
  period: ReportPeriod;
  onSelect: (period: ReportPeriod) => void;
}

export function PeriodSelect({ period, onSelect }: PeriodSelectProps) {
  const { t } = useI18n();
  return (
    <Select
      aria-label={t("period")}
      items={reportPeriods.map((value) => ({ value, label: t(`period.${value}`) }))}
      value={period}
      onSelect={(value) => onSelect(value as ReportPeriod)}
      width="40-"
    />
  );
}
