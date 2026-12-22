import { useMemo, useState, type ComponentProps } from "react";
import { ArrowUpDown, CalendarRange, HandCoins, ListTodo, Network, Store } from "lucide-react";
import { Body, Box, Select, SlideTabs } from "@levkobe/c7one-dev";
import { DragArea } from "@levkobe/c7one-dev/dnd";
import type { Deed } from "../data/data";
import { isMentor, isSettled } from "../derived/derived";
import { useI18n } from "../i18n/i18n";
import { deedSorts, earnModes, type DeedSort, type EarnMode } from "../rules/rules";
import { useCurrentMember } from "../session/session";
import { BalanceStrip } from "./BalanceStrip";
import { defaultCatalogView, type CatalogView } from "./catalogView";
import { CatalogViewFilters } from "./CatalogViewFilters";
import { DeedTree } from "./DeedTree";
import { FilterBar } from "./FilterBar";
import { LabelledCheckbox } from "./LabelledCheckbox";
import { RandomDeedButton } from "./RandomDeedButton";
import { useStoreCommands } from "../commands/commands";
import { SponsoredTab } from "./SponsoredTab";
import { StoreDeedDialog, StoreTree } from "./StoreTree";
import { useCatalogEditing } from "./useCatalogEditing";
import { DeedBoard, useDeedCards } from "./DeedBoard";

const planTab = "plan";
const hierarchyTab = "hierarchy";

type DeedBoardTabProps = ComponentProps<typeof DeedBoard> & { isSettledHidden: boolean };

function DeedBoardTab({ isSettledHidden, ...boardProps }: DeedBoardTabProps) {
  const { t } = useI18n();
  const { cards } = boardProps;
  const shownCards = useMemo(() => (isSettledHidden ? cards.filter((card) => !isSettled(card)) : cards), [cards, isSettledHidden]);
  const emptyMessageKey = cards.length === 0 ? "earn.worksheetEmpty" : "earn.allSettled";
  return (
    <Box flow="column" width="fill" height="fill" className="gap-2 p-4">
      {shownCards.length === 0 && <Body className="text-fg-muted">{t(emptyMessageKey)}</Body>}
      <DeedBoard {...boardProps} cards={shownCards} />
    </Box>
  );
}

interface EarnFilterValues {
  mode: EarnMode;
  sort: DeedSort;
  view: CatalogView;
  isSettledHidden: boolean;
}

const defaultEarnFilterValues: EarnFilterValues = { mode: "all", sort: "manual", view: defaultCatalogView, isSettledHidden: false };

interface EarnFiltersProps {
  memberId: string;
  tab: string;
  values: EarnFilterValues;
  onValuesChange: (values: EarnFilterValues) => void;
}

function ModeSelect({ mode, onModeChange }: { mode: EarnMode; onModeChange: (mode: EarnMode) => void }) {
  const { t } = useI18n();
  const modeItems = earnModes.map((value) => ({ value, label: t(`earn.mode.${value}`) }));
  return (
    <Select
      aria-label={t("earn.mode")}
      icon={CalendarRange}
      items={modeItems}
      value={mode}
      onSelect={(value) => onModeChange(value as EarnMode)}
      width="40-"
    />
  );
}

function SortSelect({ sort, onSortChange }: { sort: DeedSort; onSortChange: (sort: DeedSort) => void }) {
  const { t } = useI18n();
  const sortItems = deedSorts.map((value) => ({ value, label: t(`earn.sort.${value}`) }));
  return (
    <Select
      aria-label={t("earn.sort")}
      icon={ArrowUpDown}
      items={sortItems}
      value={sort}
      onSelect={(value) => onSortChange(value as DeedSort)}
      width="40-"
    />
  );
}

function EarnFilters({ memberId, tab, values, onValuesChange }: EarnFiltersProps) {
  const { t } = useI18n();
  const isHierarchyShown = tab === hierarchyTab;
  const changeValue = <Key extends keyof EarnFilterValues>(key: Key) => (value: EarnFilterValues[Key]) => onValuesChange({ ...values, [key]: value });
  return (
    <>
      {isHierarchyShown ? (
        <ModeSelect mode={values.mode} onModeChange={changeValue("mode")} />
      ) : (
        <SortSelect sort={values.sort} onSortChange={changeValue("sort")} />
      )}
      <CatalogViewFilters
        side="earn"
        memberId={memberId}
        view={values.view}
        onViewChange={changeValue("view")}
        isKindShown={isHierarchyShown}
      />
      {tab === planTab && (
        <LabelledCheckbox label={t("earn.hideSettled")} checked={values.isSettledHidden} onCheckedChange={changeValue("isSettledHidden")} />
      )}
    </>
  );
}

function MemberEarnPage({ memberId }: { memberId: string }) {
  const { t } = useI18n();
  const [filterValues, setFilterValues] = useState(defaultEarnFilterValues);
  const { mode, sort, view, isSettledHidden } = filterValues;
  const [tab, setTab] = useState(planTab);
  const [openStoreDeed, setOpenStoreDeed] = useState<Deed>();
  const { editItem: openDeed, nodeActions, createButtons, editorDialogs } = useCatalogEditing("earn");
  const { addFromStore } = useStoreCommands(memberId);
  const deedCards = useDeedCards(memberId, view, sort);

  return (
    <Box flow="column" width="fill" height="fill">
      <BalanceStrip memberId={memberId} />
      <FilterBar
        actions={
          <>
            <RandomDeedButton memberId={memberId} cards={deedCards} />
            {createButtons}
          </>
        }
      >
        <EarnFilters memberId={memberId} tab={tab} values={filterValues} onValuesChange={setFilterValues} />
      </FilterBar>
      <DragArea>
        <SlideTabs
          width="fill"
          height="fill"
          value={tab}
          onValueChange={setTab}
          items={[
            {
              value: planTab,
              icon: ListTodo,
              label: t("earn.plan"),
              content: (
                <DeedBoardTab
                  memberId={memberId}
                  cards={deedCards}
                  sort={sort}
                  colorBy={view.colorBy}
                  isSettledHidden={isSettledHidden}
                  onOpen={openDeed}
                />
              ),
            },
            {
              value: hierarchyTab,
              icon: Network,
              label: t("earn.hierarchy"),
              content: (
                <DeedTree
                  memberId={memberId}
                  mode={mode}
                  view={view}
                  kinds={view.kinds}
                  layout="vertical"
                  onOpen={openDeed}
                  nodeActions={nodeActions}
                />
              ),
            },
            {
              value: "store",
              icon: Store,
              label: t("earn.store"),
              content: <StoreTree memberId={memberId} view={view} emptyCategories="hide" onOpen={setOpenStoreDeed} nodeActions={nodeActions} />,
            },
            {
              value: "sponsored",
              icon: HandCoins,
              label: t("earn.sponsored"),
              content: <SponsoredTab memberId={memberId} onOpen={openDeed} onOpenStoreDeed={setOpenStoreDeed} />,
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
  const { editItem, nodeActions, createButtons, editorDialogs } = useCatalogEditing("earn");
  return (
    <Box flow="column" width="fill" height="fill">
      <FilterBar actions={createButtons}>
        <CatalogViewFilters side="earn" memberId={memberId} view={view} onViewChange={setView} />
      </FilterBar>
      <StoreTree memberId={memberId} view={view} emptyCategories="show" onOpen={editItem} nodeActions={nodeActions} />
      {editorDialogs}
    </Box>
  );
}

export function EarnPage() {
  const member = useCurrentMember();
  if (!member) return null;
  return isMentor(member) ? <MentorEarnPage memberId={member.id} /> : <MemberEarnPage memberId={member.id} />;
}
