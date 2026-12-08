import { useCallback, useState } from "react";
import { Box, Select, Surface } from "@levkobe/c7one-dev";
import { RecordTable, useRows, type LedgerEntry } from "../data/data";
import { memberName } from "../derived/derived";
import { useI18n } from "../i18n/i18n";
import { entryTypes } from "../rules/rules";
import { anyValue } from "./anyValue";

const ledgerColumns = [
  "at",
  "memberId",
  "type",
  "amount",
  "counterpartId",
  "note",
] as const;

export function LogPage() {
  const { t } = useI18n();
  const members = useRows("members");
  const profiles = useRows("profiles");
  const [memberId, setMemberId] = useState(anyValue);
  const [type, setType] = useState(anyValue);
  const isShown = useCallback(
    (entry: LedgerEntry) =>
      (memberId === anyValue || entry.memberId === memberId) &&
      (type === anyValue || entry.type === type),
    [memberId, type],
  );
  const memberItems = [
    { value: anyValue, label: t("log.everyone") },
    ...members.map((member) => ({
      value: member.id,
      label: memberName(member, profiles),
    })),
  ];
  const typeItems = [
    { value: anyValue, label: t("log.allTypes") },
    ...entryTypes.map((value) => ({ value, label: t(`choice.type.${value}`) })),
  ];

  return (
    <Box flow="column" width="fill" className="gap-4 p-6">
      <Surface elevated title={t("page.log")}>
        <Box flow="row" width="fill" className="flex-wrap gap-2">
          <Select
            aria-label={t("log.member")}
            items={memberItems}
            value={memberId}
            onSelect={setMemberId}
            width="40-"
          />
          <Select
            aria-label={t("log.type")}
            items={typeItems}
            value={type}
            onSelect={setType}
            width="40-"
          />
        </Box>
        <RecordTable
          table="ledger"
          columns={ledgerColumns}
          filter={isShown}
          sort={{ by: "at", direction: "desc" }}
          emptyMessage={t("log.empty")}
        />
      </Surface>
    </Box>
  );
}
