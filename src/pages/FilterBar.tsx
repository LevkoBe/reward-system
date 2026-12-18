import type { ReactNode } from "react";
import { Bar } from "@levkobe/c7one-dev";
import { useI18n } from "../i18n/i18n";

interface FilterBarProps {
  children: ReactNode;
  actions?: ReactNode;
}

export function FilterBar({ children, actions }: FilterBarProps) {
  const { t } = useI18n();
  return (
    <Bar
      edge="bottom"
      role="group"
      aria-label={t("filter.title")}
      trailing={actions}
      className="gap-2 px-4 py-2 bg-bg-elevated/50"
    >
      {children}
    </Bar>
  );
}
