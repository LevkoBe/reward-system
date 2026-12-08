import { useMemo, type ReactNode } from "react";
import type { Source } from "@levkobe/c7one-dev/data";
import { useI18n } from "../i18n/i18n";
import { DataProvider } from "./groupData";
import { labelOfLocale } from "./labelOf";

export function GroupDataProvider({
  source,
  children,
}: {
  source: Source;
  children: ReactNode;
}) {
  const { locale } = useI18n();
  const labelOf = useMemo(() => labelOfLocale(locale), [locale]);
  return (
    <DataProvider source={source} labelOf={labelOf}>
      {children}
    </DataProvider>
  );
}
