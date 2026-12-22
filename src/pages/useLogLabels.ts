import { useCallback, useMemo } from "react";
import type { LogRow, SubmissionLine } from "../derived/derived";
import { useI18n } from "../i18n/i18n";
import type { Price } from "../rules/rules";
import type { LogLineLabels } from "./logLines";
import { useCoins } from "./useCoins";
import { useMemberNameById } from "./useMemberNameById";
import { useSubmissionLineLabel } from "./useSubmissionLineLabel";

export function useLogLineText(): (line: SubmissionLine) => string {
  const { t } = useI18n();
  const labelOf = useSubmissionLineLabel();
  return useCallback(
    (line: SubmissionLine) => {
      const counted = line.netCount === 1 ? labelOf(line) : t("log.lineCount", { count: line.netCount, line: labelOf(line) });
      return line.isDeclined ? `${counted} · ${t("log.declined")}` : counted;
    },
    [t, labelOf],
  );
}

export function useLogLabels(): LogLineLabels {
  const { t } = useI18n();
  const coins = useCoins();
  const nameById = useMemberNameById();
  const lineTextOf = useLogLineText();
  return useMemo(() => {
    const nameOf = (memberId: string) => nameById.get(memberId) ?? memberId;
    const signedPrice = (price: Price) => `${price.count > 0 ? "+" : ""}${coins.price(price)}`;
    const counterpartOf = (row: LogRow) => (row.counterpartId ? `→ ${nameOf(row.counterpartId)}` : "");
    const explanationOf = (row: LogRow) => {
      if (row.type === "edit") return t("log.mentorEdited", { name: row.note ?? "" });
      if (row.lines.length > 0) return row.lines.map(lineTextOf).join(", ");
      return row.note ?? "";
    };
    return {
      nameOf,
      typeOf: (type) => t(`choice.type.${type}`),
      amountOf: (row) => row.prices.map(signedPrice).join(" · "),
      reasonOf: (row) => [counterpartOf(row), explanationOf(row)].filter((part) => part !== "").join("  "),
    };
  }, [t, coins, nameById, lineTextOf]);
}
