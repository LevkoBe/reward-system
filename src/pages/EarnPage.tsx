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
import { Inbox } from "./Inbox";
import { ScheduledTab } from "./ScheduledTab";

interface DeedViewProps {
  memberId: string;
  mode: EarnMode;
  categoryId: string;
}

function KindTree(view: DeedViewProps) {
  const { t } = useI18n();
  const [kind, setKind] = useState<DeedKind | AnyValue>("habit");
  const kindItems = [
    { value: anyValue, label: t("filter.allKinds") },
    ...deedKinds.map((value) => ({ value, label: t(`choice.kind.${value}`) })),
  ];
  return (
    <Box flow="column" width="fill" height="fill">
      <Box flow="row" width="fill" className="px-6 pt-2">
        <Select
          aria-label={t("filter.kind")}
          items={kindItems}
          value={kind}
          onSelect={(value) => setKind(value as DeedKind | AnyValue)}
          width="40-"
        />
      </Box>
      <DeedTree {...view} kind={kind} layout="tidy" />
    </Box>
  );
}

function MemberEarnPage({ memberId }: { memberId: string }) {
  const { t } = useI18n();
  const [mode, setMode] = useState<EarnMode>("all");
  const [categoryId, setCategoryId] = useState<string>(anyValue);
  const modeItems = earnModes.map((value) => ({
    value,
    label: t(`earn.mode.${value}`),
  }));
  const view = { memberId, mode, categoryId };
  return (
    <Box flow="column" width="fill" height="fill">
      <BalanceStrip memberId={memberId} />
      <Box flow="row" width="fill" className="flex-wrap gap-2 px-6">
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
      </Box>
      <SlideTabs
        width="fill"
        height="fill"
        items={[
          {
            value: "tree",
            label: t("earn.tree"),
            content: <KindTree {...view} />,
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
