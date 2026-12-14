import { useState, type ComponentProps } from "react";
import { Body, Box, MultiSelect, Select, SlideTabs } from "@levkobe/c7one-dev";
import { DragArea } from "@levkobe/c7one-dev/dnd";
import type { Deed } from "../data/data";
import { isMentor, isPublic } from "../derived/derived";
import { useI18n } from "../i18n/i18n";
import { deedKinds, deedSorts, earnModes, type DeedKind, type DeedSort, type EarnMode } from "../rules/rules";
import { useCurrentMember } from "../session/session";
import { BalanceStrip } from "./BalanceStrip";
import { defaultCatalogView, type CatalogView } from "./catalogView";
import { CatalogViewFilters } from "./CatalogViewFilters";
import { DeedTree } from "./DeedTree";
import { FilterBar } from "./FilterBar";
import { RandomDeedButton } from "./RandomDeedButton";
import { useStoreCommands } from "../commands/commands";
import { SponsoredTab } from "./SponsoredTab";
import { StoreDeedDialog, StoreTree } from "./StoreTree";
import { useCatalogEditing } from "./useCatalogEditing";
import { DeedBoard, useDayCards, useDayColumns, usePlanCards, usePlanColumns } from "./DeedBoard";

const hierarchyTab = "hierarchy";

function DeedBoardTab({ emptyMessage, ...boardProps }: ComponentProps<typeof DeedBoard> & { emptyMessage: string }) {
  return (
    <Box flow="column" width="fill" height="fill" className="gap-2 p-4">
      {boardProps.cards.length === 0 && <Body className="text-fg-muted">{emptyMessage}</Body>}
      <DeedBoard {...boardProps} />
    </Box>
  );
}

interface EarnFilterValues {
  mode: EarnMode;
  sort: DeedSort;
  kinds: readonly DeedKind[];
  view: CatalogView;
}

const defaultEarnFilterValues: EarnFilterValues = { mode: "all", sort: "manual", kinds: [], view: defaultCatalogView };

interface EarnFiltersProps {
  memberId: string;
  isHierarchyShown: boolean;
  values: EarnFilterValues;
  onValuesChange: (values: EarnFilterValues) => void;
}

function ModeSelect({ mode, onModeChange, disabled }: { mode: EarnMode; onModeChange: (mode: EarnMode) => void; disabled: boolean }) {
  const { t } = useI18n();
  const modeItems = earnModes.map((value) => ({ value, label: t(`earn.mode.${value}`) }));
  return (
    <Select
      aria-label={t("earn.mode")}
      items={modeItems}
      value={mode}
      onSelect={(value) => onModeChange(value as EarnMode)}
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

function KindMultiSelect({ kinds, onKindsChange, disabled }: { kinds: readonly DeedKind[]; onKindsChange: (kinds: DeedKind[]) => void; disabled: boolean }) {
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

function EarnFilters({ memberId, isHierarchyShown, values, onValuesChange }: EarnFiltersProps) {
  const changeValue = <Key extends keyof EarnFilterValues>(key: Key) => (value: EarnFilterValues[Key]) => onValuesChange({ ...values, [key]: value });
  return (
    <>
      <ModeSelect mode={values.mode} onModeChange={changeValue("mode")} disabled={!isHierarchyShown} />
      <SortSelect sort={values.sort} onSortChange={changeValue("sort")} disabled={isHierarchyShown} />
      <KindMultiSelect kinds={values.kinds} onKindsChange={changeValue("kinds")} disabled={!isHierarchyShown} />
      <CatalogViewFilters side="earn" memberId={memberId} view={values.view} onViewChange={changeValue("view")} />
    </>
  );
}

function MemberEarnPage({ memberId }: { memberId: string }) {
  const { t } = useI18n();
  const [filterValues, setFilterValues] = useState(defaultEarnFilterValues);
  const { mode, sort, kinds, view } = filterValues;
  const [tab, setTab] = useState("today");
  const [openStoreDeed, setOpenStoreDeed] = useState<Deed>();
  const { editItem: openDeed, editCategory, createButtons, editorDialogs } = useCatalogEditing("earn");
  const { addFromStore } = useStoreCommands(memberId);
  const planCards = usePlanCards(memberId, view, sort);
  const dayCards = useDayCards(memberId, view, sort);
  const boardProps = { memberId, sort, colorBy: view.colorBy, onOpen: openDeed };
  const planColumns = usePlanColumns();
  const dayColumns = useDayColumns();

  return (
    <Box flow="column" width="fill" height="fill">
      <BalanceStrip memberId={memberId} />
      <FilterBar
        actions={
          <>
            <RandomDeedButton memberId={memberId} cards={planCards} />
            {createButtons}
          </>
        }
      >
        <EarnFilters memberId={memberId} isHierarchyShown={tab === hierarchyTab} values={filterValues} onValuesChange={setFilterValues} />
      </FilterBar>
      <DragArea>
        <SlideTabs
          width="fill"
          height="fill"
          value={tab}
          onValueChange={setTab}
          items={[
            {
              value: "today",
              label: t("earn.today"),
              content: <DeedBoardTab {...boardProps} cards={dayCards} columns={dayColumns} emptyMessage={t("earn.todayEmpty")} />,
            },
            {
              value: "plan",
              label: t("earn.plan"),
              content: <DeedBoardTab {...boardProps} cards={planCards} columns={planColumns} emptyMessage={t("earn.worksheetEmpty")} />,
            },
            {
              value: hierarchyTab,
              label: t("earn.hierarchy"),
              content: (
                <DeedTree
                  memberId={memberId}
                  mode={mode}
                  view={view}
                  kinds={kinds}
                  layout="vertical"
                  onOpen={openDeed}
                  onCategoryEdit={editCategory}
                />
              ),
            },
            {
              value: "store",
              label: t("earn.store"),
              content: <StoreTree memberId={memberId} view={view} onOpen={setOpenStoreDeed} onCategoryEdit={editCategory} />,
            },
            {
              value: "sponsored",
              label: t("earn.sponsored"),
              content: <SponsoredTab memberId={memberId} onOpen={openDeed} />,
            },
          ]}
        />
      </DragArea>
      <StoreDeedDialog storeDeed={openStoreDeed} onAdd={addFromStore} onClose={() => setOpenStoreDeed(undefined)} />
      {editorDialogs}
    </Box>
  );
}

function MentorEarnPage({ memberId }: { memberId: string }) {
  const [view, setView] = useState(defaultCatalogView);
  const [sponsoredDeed, setSponsoredDeed] = useState<Deed>();
  const { editItem, editCategory, createButtons, editorDialogs } = useCatalogEditing("earn");
  const openStoreDeed = (deed: Deed) => (isPublic(deed) ? editItem(deed) : setSponsoredDeed(deed));
  return (
    <Box flow="column" width="fill" height="fill">
      <FilterBar actions={createButtons}>
        <CatalogViewFilters side="earn" memberId={memberId} view={view} onViewChange={setView} />
      </FilterBar>
      <StoreTree memberId={memberId} view={view} onOpen={openStoreDeed} onCategoryEdit={editCategory} />
      <StoreDeedDialog storeDeed={sponsoredDeed} onClose={() => setSponsoredDeed(undefined)} />
      {editorDialogs}
    </Box>
  );
}

export function EarnPage() {
  const member = useCurrentMember();
  if (!member) return null;
  return isMentor(member) ? <MentorEarnPage memberId={member.id} /> : <MemberEarnPage memberId={member.id} />;
}
