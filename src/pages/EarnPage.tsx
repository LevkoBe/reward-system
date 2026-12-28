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
import { defaultCatalogView, type ShowOption } from "./catalogView";
import { CatalogViewFilters } from "./CatalogViewFilters";
import type { OptionalFacet } from "./CatalogFilterSelect";
import { DuplicatesButton } from "./DuplicatesDialog";
import { DeletedDeedsButton } from "./DeletedDeedsDialog";
import { DeedTree } from "./DeedTree";
import { FilterBar } from "./FilterBar";
import { RandomDeedButton } from "./RandomDeedButton";
import { useStoreCommands } from "../commands/commands";
import { SponsoredTab } from "./SponsoredTab";
import { StoreDeedDialog, StoreTree } from "./StoreTree";
import { useCatalogEditing } from "./useCatalogEditing";
import { DeedBoard, useDeedCards } from "./DeedBoard";
import { defaultCatalogFilters, useRememberedFilters, type CatalogFilters } from "./useRememberedFilters";

const planTab = "plan";
const hierarchyTab = "hierarchy";
const optionalFacetsByTab: Partial<Record<string, readonly OptionalFacet[]>> = { [planTab]: ["show"], [hierarchyTab]: ["kind"] };

type DeedBoardTabProps = Omit<ComponentProps<typeof DeedBoard>, "areDetailsShown"> & { shown: readonly ShowOption[] };

function DeedBoardTab({ shown, ...boardProps }: DeedBoardTabProps) {
  const isSettledHidden = !shown.includes("done");
  const { t } = useI18n();
  const { cards } = boardProps;
  const shownCards = useMemo(() => (isSettledHidden ? cards.filter((card) => !isSettled(card)) : cards), [cards, isSettledHidden]);
  const emptyMessageKey = cards.length === 0 ? "earn.worksheetEmpty" : "earn.allSettled";
  return (
    <Box flow="column" width="fill" height="fill" className="gap-2 p-4">
      {shownCards.length === 0 && <Body className="text-fg-muted">{t(emptyMessageKey)}</Body>}
      <DeedBoard {...boardProps} cards={shownCards} areDetailsShown={shown.includes("steps")} />
    </Box>
  );
}

interface EarnFilterValues extends CatalogFilters {
  mode: EarnMode;
  sort: DeedSort;
}

const defaultEarnFilterValues: EarnFilterValues = { mode: "all", sort: "manual", view: defaultCatalogView };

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
        optionalFacets={optionalFacetsByTab[tab]}
      />
    </>
  );
}

function MemberEarnPage({ memberId }: { memberId: string }) {
  const { t } = useI18n();
  const [filterValues, setFilterValues] = useRememberedFilters("earn", memberId, defaultEarnFilterValues);
  const { mode, sort, view } = filterValues;
  const [tab, setTab] = useState(planTab);
  const [openStoreDeed, setOpenStoreDeed] = useState<Deed>();
  const { editItem: openDeed, nodeActions, createButtons, editorDialogs } = useCatalogEditing("earn");
  const { addFromStore } = useStoreCommands(memberId);
  const openFromStore = (storeDeed: Deed) => (storeDeed.ownerId === memberId ? openDeed(storeDeed) : setOpenStoreDeed(storeDeed));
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
                  shown={view.shown}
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
              content: <StoreTree memberId={memberId} view={view} emptyCategories="hide" onOpen={openFromStore} nodeActions={nodeActions} />,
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
      <StoreDeedDialog memberId={memberId} storeDeed={openStoreDeed} onAdd={addFromStore} onClose={() => setOpenStoreDeed(undefined)} />
      {editorDialogs}
    </Box>
  );
}

function MentorEarnPage({ memberId }: { memberId: string }) {
  const [{ view }, setFilters] = useRememberedFilters("earn", memberId, defaultCatalogFilters);
  const { editItem, nodeActions, createButtons, editorDialogs } = useCatalogEditing("earn");
  return (
    <Box flow="column" width="fill" height="fill">
      <FilterBar
        actions={
          <>
            <DeletedDeedsButton />
            <DuplicatesButton />
            {createButtons}
          </>
        }
      >
        <CatalogViewFilters side="earn" memberId={memberId} view={view} onViewChange={(nextView) => setFilters({ view: nextView })} />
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
