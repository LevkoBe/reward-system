import { useState, type ReactNode } from "react";
import { Plus } from "lucide-react";
import { Box, Button, Icon, Select, SlideTabs, type Entries } from "@levkobe/c7one-dev";
import { DragArea } from "@levkobe/c7one-dev/dnd";
import type { Deed } from "../data/data";
import type { DeedCard } from "../derived/derived";
import { useI18n } from "../i18n/i18n";
import { deedKinds, earnModes, type DeedKind, type EarnMode } from "../rules/rules";
import { useCurrentMember } from "../session/session";
import { anyValue, type AnyValue } from "./anyValue";
import { BalanceStrip } from "./BalanceStrip";
import { CategorySelect } from "./CategorySelect";
import { DeedTree } from "./DeedTree";
import { FilterBar } from "./FilterBar";
import { ItemEditorDialog, type ItemEditorSubject } from "./ItemEditor";
import {
  BacklogQuickAdd,
  DeedBoard,
  useBacklogColumns,
  useDeedCards,
  useDoneColumns,
  usePlanColumns,
} from "./DeedBoard";

const treeTab = "tree";
interface DeedBoardTabProps {
  memberId: string;
  cards: readonly DeedCard[];
  columns: Entries;
  onOpen: (deed: Deed) => void;
  header?: ReactNode;
}

function DeedBoardTab({ header, ...boardProps }: DeedBoardTabProps) {
  return (
    <Box flow="column" width="fill" height="fill" className="gap-3 p-4">
      {header}
      <DeedBoard {...boardProps} />
    </Box>
  );
}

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

function NewDeedButton({ onClick }: { onClick: () => void }) {
  const { t } = useI18n();
  return (
    <Button variant="secondary" size="sm" onClick={onClick}>
      <Icon icon={Plus} />
      {t("create.deeds")}
    </Button>
  );
}

function TreeFilters({ mode, onModeChange, categoryId, onCategoryChange, kind, onKindChange }: {
  mode: EarnMode;
  onModeChange: (mode: EarnMode) => void;
  categoryId: string;
  onCategoryChange: (categoryId: string) => void;
  kind: DeedKind | AnyValue;
  onKindChange: (kind: DeedKind | AnyValue) => void;
}) {
  const { t } = useI18n();
  const modeItems = earnModes.map((value) => ({ value, label: t(`earn.mode.${value}`) }));
  return (
    <>
      <Select
        aria-label={t("earn.mode")}
        items={modeItems}
        value={mode}
        onSelect={(value) => onModeChange(value as EarnMode)}
        width="40-"
      />
      <CategorySelect side="earn" value={categoryId} onSelect={onCategoryChange} />
      <KindSelect kind={kind} onKindChange={onKindChange} />
    </>
  );
}

function MemberEarnPage({ memberId }: { memberId: string }) {
  const { t } = useI18n();
  const [mode, setMode] = useState<EarnMode>("all");
  const [categoryId, setCategoryId] = useState<string>(anyValue);
  const [kind, setKind] = useState<DeedKind | AnyValue>(anyValue);
  const [tab, setTab] = useState("backlog");
  const [editorSubject, setEditorSubject] = useState<ItemEditorSubject>();
  const openDeed = (deed: Deed) => setEditorSubject({ purpose: "edit", item: deed });
  const cards = useDeedCards(memberId);
  const boardProps = { memberId, cards, onOpen: openDeed };
  const backlogColumns = useBacklogColumns();
  const planColumns = usePlanColumns();
  const doneColumns = useDoneColumns();

  return (
    <Box flow="column" width="fill" height="fill">
      <BalanceStrip memberId={memberId} />
      <FilterBar actions={<NewDeedButton onClick={() => setEditorSubject({ purpose: "create" })} />}>
        {tab === treeTab && (
          <TreeFilters
            mode={mode}
            onModeChange={setMode}
            categoryId={categoryId}
            onCategoryChange={setCategoryId}
            kind={kind}
            onKindChange={setKind}
          />
        )}
      </FilterBar>
      <DragArea>
        <SlideTabs
          width="fill"
          height="fill"
          value={tab}
          onValueChange={setTab}
          items={[
            {
              value: "backlog",
              label: t("earn.backlog"),
              content: (
                <DeedBoardTab {...boardProps} columns={backlogColumns} header={<BacklogQuickAdd memberId={memberId} />} />
              ),
            },
            {
              value: "plan",
              label: t("earn.plan"),
              content: <DeedBoardTab {...boardProps} columns={planColumns} />,
            },
            {
              value: "done",
              label: t("earn.done"),
              content: <DeedBoardTab {...boardProps} columns={doneColumns} />,
            },
            {
              value: treeTab,
              label: t("earn.tree"),
              content: (
                <DeedTree
                  memberId={memberId}
                  mode={mode}
                  categoryId={categoryId}
                  kind={kind}
                  layout="vertical"
                  onOpen={openDeed}
                />
              ),
            },
          ]}
        />
      </DragArea>
      <ItemEditorDialog table="deeds" subject={editorSubject} onClose={() => setEditorSubject(undefined)} />
    </Box>
  );
}

export function EarnPage() {
  const member = useCurrentMember();
  return member ? <MemberEarnPage memberId={member.id} /> : null;
}
