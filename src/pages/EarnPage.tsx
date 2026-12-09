import { useState } from "react";
import { Box, Select, SlideTabs } from "@levkobe/c7one-dev";
import { useI18n } from "../i18n/i18n";
import {
  deedKinds,
  earnModes,
  type DeedKind,
  type EarnMode,
} from "../rules/rules";
import { useCurrentMember } from "../session/session";
import { BacklogTab } from "./BacklogTab";
import { anyValue, type AnyValue } from "./anyValue";
import { BalanceStrip } from "./BalanceStrip";
import { CategorySelect } from "./CategorySelect";
import { DeedTree } from "./DeedTree";
import { FilterBar } from "./FilterBar";
import { Inbox } from "./Inbox";
import { ScheduledTab } from "./ScheduledTab";

const treeTab = "tree";

function KindSelect({
  kind,
  onKindChange,
}: {
  kind: DeedKind | AnyValue;
  onKindChange: (kind: DeedKind | AnyValue) => void;
}) {
  const { t } = useI18n();
  const kindItems = [
    { value: anyValue, label: t("filter.allKinds") },
    ...deedKinds.map((value) => ({ value, label: t(`choice.kind.${value}`) })),
  ];
  return (
    <Select
      aria-label={t("filter.kind")}
      items={kindItems}
      value={kind}
      onSelect={(value) => onKindChange(value as DeedKind | AnyValue)}
      width="40-"
    />
  );
}

function MemberEarnPage({ memberId }: { memberId: string }) {
  const { t } = useI18n();
  const [mode, setMode] = useState<EarnMode>("all");
  const [categoryId, setCategoryId] = useState<string>(anyValue);
  const [kind, setKind] = useState<DeedKind | AnyValue>("habit");
  const [tab, setTab] = useState(treeTab);
  const modeItems = earnModes.map((value) => ({
    value,
    label: t(`earn.mode.${value}`),
  }));
  const view = { memberId, mode, categoryId };
  return (
    <Box flow="column" width="fill" height="fill">
      <BalanceStrip memberId={memberId} />
      <FilterBar>
        <Select
          aria-label={t("earn.mode")}
          items={modeItems}
          value={mode}
          onSelect={(value) => setMode(value as EarnMode)}
          width="40-"
        />
        <CategorySelect
          side="earn"
          value={categoryId}
          onSelect={setCategoryId}
        />
        {tab === treeTab && <KindSelect kind={kind} onKindChange={setKind} />}
      </FilterBar>
      <SlideTabs
        width="fill"
        height="fill"
        value={tab}
        onValueChange={setTab}
        items={[
          {
            value: treeTab,
            label: t("earn.tree"),
            content: <DeedTree {...view} kind={kind} layout="vertical" />,
          },
          {
            value: "one-time",
            label: t("earn.oneTime"),
            content: (
              <DeedTree {...view} kind="one-time" layout="outline" showsDone />
            ),
          },
          {
            value: "scheduled",
            label: t("earn.scheduled"),
            content: <ScheduledTab memberId={memberId} />,
          },
          {
            value: "backlog",
            label: t("earn.backlog"),
            content: <BacklogTab memberId={memberId} />,
          },
          {
            value: "inbox",
            label: t("earn.inbox"),
            content: <Inbox memberId={memberId} />,
          },
        ]}
      />
    </Box>
  );
}

export function EarnPage() {
  const member = useCurrentMember();
  return member ? <MemberEarnPage memberId={member.id} /> : null;
}
