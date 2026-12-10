import type { ReactNode } from "react";
import { Filter } from "lucide-react";
import { Bar, Icon } from "@levkobe/c7one-dev";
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
      leading={<Icon icon={Filter} className="size-4 text-fg-muted" />}
      trailing={actions}
      className="flex-wrap gap-2 px-6 py-2 bg-bg-elevated/50"
    >
      {children}
    </Bar>
  );
}
