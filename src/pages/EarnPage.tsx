import { useState, type ComponentProps } from "react";
import { Box, MultiSelect, Select, SlideTabs } from "@levkobe/c7one-dev";
import { DragArea } from "@levkobe/c7one-dev/dnd";
import type { Deed } from "../data/data";
import { isEditableBy } from "../derived/derived";
import { useI18n } from "../i18n/i18n";
import { deedKinds, deedSorts, earnModes, type BacklogQuadrant, type DeedKind, type DeedSort, type EarnMode } from "../rules/rules";
import { useCurrentMember } from "../session/session";
import { BalanceStrip } from "./BalanceStrip";
import { useCategoryEditor } from "./CategoryEditorDialog";
import { CategoryMultiSelect } from "./CategorySelect";
import { CreateButton } from "./CreateButton";
import { DeedTree } from "./DeedTree";
import { FilterBar } from "./FilterBar";
import { ItemEditorDialog, type ItemEditorSubject } from "./ItemEditor";
import { RandomDeedButton } from "./RandomDeedButton";
import { usePlanCommands } from "../commands/commands";
import {
  DeedBoard,
  useBacklogColumns,
  useDeedCards,
  useDoneColumns,
  usePlanColumns,
} from "./DeedBoard";

const treeTab = "tree";
function DeedBoardTab(boardProps: ComponentProps<typeof DeedBoard>) {
  return (
    <Box flow="column" width="fill" height="fill" className="p-4">
      <DeedBoard {...boardProps} />
    </Box>
  );
}

function KindMultiSelect({
  kinds,
  onKindsChange,
  disabled,
}: {
  kinds: readonly DeedKind[];
  onKindsChange: (kinds: DeedKind[]) => void;
  disabled: boolean;
}) {
  const { t } = useI18n();
  const kindItems = deedKinds.map((value) => ({ value, label: t(`choice.kind.${value}`) }));
  return (
    <MultiSelect
      aria-label={t("filter.kind")}
      emptyLabel={t("filter.allKinds")}
      items={kindItems}
      values={kinds}
      onValuesChange={(values) => onKindsChange(values as DeedKind[])}
      disabled={disabled}
      width="40-"
    />
  );
}

function SortSelect({ sort, onSortChange, disabled }: { sort: DeedSort; onSortChange: (sort: DeedSort) => void; disabled: boolean }) {
  const { t } = useI18n();
  const sortItems = deedSorts.map((value) => ({ value, label: t(`earn.sort.${value}`) }));
  return (
    <Select
      aria-label={t("earn.sort")}
      items={sortItems}
      value={sort}
      onSelect={(value) => onSortChange(value as DeedSort)}
      disabled={disabled}
      width="40-"
    />
  );
}

function EarnFilters({ isTreeShown, mode, onModeChange, sort, onSortChange, categoryIds, onCategoriesChange, kinds, onKindsChange }: {
  isTreeShown: boolean;
  mode: EarnMode;
  onModeChange: (mode: EarnMode) => void;
  sort: DeedSort;
  onSortChange: (sort: DeedSort) => void;
  categoryIds: readonly string[];
  onCategoriesChange: (categoryIds: string[]) => void;
  kinds: readonly DeedKind[];
  onKindsChange: (kinds: DeedKind[]) => void;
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
        disabled={!isTreeShown}
        width="40-"
      />
      <SortSelect sort={sort} onSortChange={onSortChange} disabled={isTreeShown} />
      <CategoryMultiSelect side="earn" values={categoryIds} onValuesChange={onCategoriesChange} />
      <KindMultiSelect kinds={kinds} onKindsChange={onKindsChange} disabled={!isTreeShown} />
    </>
  );
}

function MemberEarnPage({ memberId }: { memberId: string }) {
  const { t } = useI18n();
  const [mode, setMode] = useState<EarnMode>("all");
  const [sort, setSort] = useState<DeedSort>("manual");
  const [categoryIds, setCategoryIds] = useState<string[]>([]);
  const [kinds, setKinds] = useState<DeedKind[]>([]);
  const [tab, setTab] = useState("backlog");
  const [editorSubject, setEditorSubject] = useState<ItemEditorSubject>();
  const { editCategory, newCategoryButton, categoryEditorDialog } = useCategoryEditor("earn");
  const openDeed = (deed: Deed) => isEditableBy(deed, memberId) && setEditorSubject({ purpose: "edit", item: deed });
  const cards = useDeedCards(memberId, categoryIds, sort);
  const boardProps = { memberId, cards, sort, onOpen: openDeed };
  const { createBacklogDeed } = usePlanCommands(memberId);
  const backlogColumns = useBacklogColumns();
  const planColumns = usePlanColumns();
  const doneColumns = useDoneColumns();

  return (
    <Box flow="column" width="fill" height="fill">
      <BalanceStrip memberId={memberId} />
      <FilterBar
        actions={
          <>
            <RandomDeedButton memberId={memberId} cards={cards} />
            {newCategoryButton}
            <CreateButton label={t("create.deeds")} onClick={() => setEditorSubject({ purpose: "create" })} />
          </>
        }
      >
        <EarnFilters
          isTreeShown={tab === treeTab}
          mode={mode}
          onModeChange={setMode}
          sort={sort}
          onSortChange={setSort}
          categoryIds={categoryIds}
          onCategoriesChange={setCategoryIds}
          kinds={kinds}
          onKindsChange={setKinds}
        />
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
                <DeedBoardTab
                  {...boardProps}
                  columns={backlogColumns}
                  onCreate={(quadrant, name) => createBacklogDeed(name, quadrant as BacklogQuadrant)}
                />
              ),
            },
            {
              value: "plan",
              label: t("earn.plan"),
              content: <DeedBoardTab {...boardProps} columns={planColumns} />,
            },
            {
              value: treeTab,
              label: t("earn.tree"),
              content: (
                <DeedTree
                  memberId={memberId}
                  mode={mode}
                  categoryIds={categoryIds}
                  kinds={kinds}
                  layout="vertical"
                  onOpen={openDeed}
                  onCategoryEdit={editCategory}
                />
              ),
            },
            {
              value: "done",
              label: t("earn.done"),
              content: <DeedBoardTab {...boardProps} columns={doneColumns} />,
            },
          ]}
        />
      </DragArea>
      <ItemEditorDialog table="deeds" subject={editorSubject} onClose={() => setEditorSubject(undefined)} />
      {categoryEditorDialog}
    </Box>
  );
}

export function EarnPage() {
  const member = useCurrentMember();
  return member ? <MemberEarnPage memberId={member.id} /> : null;
}
