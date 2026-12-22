import { useState } from "react";
import { Terminal } from "lucide-react";
import { Box, Button, cn, Icon, Item, Modal, Select, Surface, Table, type ColumnDef } from "@levkobe/c7one-dev";
import { useRows } from "../data/data";
import { memberName, type LogRow } from "../derived/derived";
import { useI18n } from "../i18n/i18n";
import { logTypes } from "../rules/rules";
import { AdvancedLog } from "./AdvancedLog";
import { anyValue } from "./anyValue";
import { useLogLabels, useLogLineText } from "./useLogLabels";
import { useLogRows } from "./useLogRows";

function AdvancedToggle({ isAdvanced, onAdvancedChange }: { isAdvanced: boolean; onAdvancedChange: (isAdvanced: boolean) => void }) {
  const { t } = useI18n();
  return (
    <Button variant={isAdvanced ? "secondary" : "ghost"} size="sm" aria-pressed={isAdvanced} onClick={() => onAdvancedChange(!isAdvanced)}>
      <Icon icon={Terminal} />
      {t("log.advanced")}
    </Button>
  );
}

function LogLineList({ row }: { row: LogRow }) {
  const lineTextOf = useLogLineText();
  return (
    <Box flow="column" width="fill" data-log-lines="" className="gap-1 text-sm">
      {row.lines.map((line) => (
        <Item
          key={line.key}
          data-log-line={line.isDeclined ? "declined" : "paid"}
          className={cn(line.isDeclined && "text-fg-muted")}
          description={line.note}
        >
          {lineTextOf(line)}
        </Item>
      ))}
    </Box>
  );
}

function useLogColumns(): ColumnDef<LogRow>[] {
  const { t, locale } = useI18n();
  const labels = useLogLabels();
  return [
    { key: "at", header: t("field.ledger.at"), sortable: true, render: (_, row) => new Date(row.at).toLocaleString(locale) },
    { key: "memberId", header: t("field.ledger.memberId"), render: (_, row) => labels.nameOf(row.memberId) },
    { key: "type", header: t("field.ledger.type"), render: (_, row) => labels.typeOf(row.type) },
    { key: "prices", header: t("field.ledger.amount"), render: (_, row) => labels.amountOf(row) },
    { key: "note", header: t("log.reason"), render: (_, row) => labels.reasonOf(row) },
  ];
}

function SimpleLog() {
  const { t, locale } = useI18n();
  const members = useRows("members");
  const profiles = useRows("profiles");
  const rows = useLogRows();
  const columns = useLogColumns();
  const [memberId, setMemberId] = useState(anyValue);
  const [type, setType] = useState(anyValue);
  const [openRow, setOpenRow] = useState<LogRow>();
  const shownRows = rows.filter(
    (row) => (memberId === anyValue || row.memberId === memberId) && (type === anyValue || row.type === type),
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
    ...logTypes.map((value) => ({ value, label: t(`choice.type.${value}`) })),
  ];

  return (
    <>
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
      <Table
        data={shownRows}
        columns={columns}
        rowClassName={(row) => (row.lines.length > 0 ? "cursor-pointer" : undefined)}
        onRowClick={(row) => {
          if (row.lines.length > 0) setOpenRow(row);
        }}
        emptyMessage={t("log.empty")}
      />
      <Modal
        open={openRow !== undefined}
        onOpenChange={(open) => !open && setOpenRow(undefined)}
        title={t("log.detailsTitle")}
        description={openRow && new Date(openRow.at).toLocaleString(locale)}
      >
        {openRow && <LogLineList row={openRow} />}
      </Modal>
    </>
  );
}

export function LogPage() {
  const { t } = useI18n();
  const [isAdvanced, setIsAdvanced] = useState(false);
  return (
    <Box flow="column" width="fill" className="gap-4 p-4 sm:p-6">
      <Surface elevated title={t("page.log")} footer={<AdvancedToggle isAdvanced={isAdvanced} onAdvancedChange={setIsAdvanced} />}>
        {isAdvanced ? <AdvancedLog /> : <SimpleLog />}
      </Surface>
    </Box>
  );
}
