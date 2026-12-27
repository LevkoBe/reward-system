import type { ReactNode } from "react";
import { Surface, type LayoutProps } from "@levkobe/c7one-dev";
import { useI18n } from "../i18n/i18n";

export function StatsCard({
  title,
  isEmpty,
  width = "fill<48rem",
  children,
}: {
  title: string;
  isEmpty: boolean;
  width?: LayoutProps["width"];
  children: ReactNode;
}) {
  const { t } = useI18n();
  return (
    <Surface elevated width={width} title={title}>
      {isEmpty ? <p className="text-fg-muted">{t("stats.empty")}</p> : children}
    </Surface>
  );
}
