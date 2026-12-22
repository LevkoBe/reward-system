import { useCallback } from "react";
import type { SubmissionLine } from "../derived/derived";
import { useI18n } from "../i18n/i18n";

export function useSubmissionLineLabel(): (line: SubmissionLine) => string {
  const { t } = useI18n();
  return useCallback(
    (line: SubmissionLine) => {
      const name = line.deed?.name ?? t("inbox.deletedDeed");
      return line.isMissed ? `${name} · ${t("inbox.missed")}` : name;
    },
    [t],
  );
}
