import { useMemo } from "react";
import { Check, Clock, Dices, Minus, Plus, Repeat, Sun, Undo2, X } from "lucide-react";
import { Badge, Box, cn, DropdownMenu, IconButton, UndoableExit, Unit, type Entries } from "@levkobe/c7one-dev";
import { Board } from "@levkobe/c7one-dev/dnd";
import { useEarnCommands, usePlanCommands, usePublications } from "../commands/commands";
import { useRows, type Deed } from "../data/data";
import {
  catalogItemFilter,
  dayColumnOf,
  deedCards,
  deedPriceOf,
  isOverdue,
  isSettled,
  isRepeatable,
  orderAtIndex,
  planColumnOf,
  sortedCards,
  type DeedCard,
  type DeedColumn,
  type DeedPayment,
  type StandingContext,
} from "../derived/derived";
import { useI18n } from "../i18n/i18n";
import { useItemColor } from "../look/look";
import { periods, type ColorBy, type DeedSort } from "../rules/rules";
import type { CatalogView } from "./catalogView";
import { CountMark } from "./CountMark";
import { DeedPriceBadge } from "./DeedPriceBadge";
import { EstimateMark } from "./EstimateMark";
import { ItemTextListMarks } from "./ItemTextLists";
import { LabelledIcon } from "./LabelledIcon";
import { PaymentChip } from "./PaymentChip";
import { signedCount } from "./signedCount";
import { StreakMark } from "./StreakMarks";
import { useDayScheduleEntries } from "./useDayScheduleEntries";
import { useCurrentStreakOf, useMemberEarnings } from "./useMemberEarnings";

type ColumnOfDeed = (deed: Deed) => DeedColumn | undefined;
type ColumnsAt = (context: StandingContext) => ColumnOfDeed;

function useBoardCards(memberId: string, view: CatalogView, sort: DeedSort, columnsAt: ColumnsAt): DeedCard[] {
  const { worksheet, standingOfDeed, standingContext, records } = useMemberEarnings(memberId);
  const columnOfDeed = useMemo(() => columnsAt(standingContext), [columnsAt, standingContext]);
  const categories = useRows("categories");
  const cards = useMemo(() => {
    const isShown = catalogItemFilter({ categoryIds: view.categoryIds, tags: view.tags }, categories, "earn");
    return deedCards(worksheet.filter(isShown), standingOfDeed, columnOfDeed);
  }, [worksheet, standingOfDeed, columnOfDeed, view.categoryIds, view.tags, categories]);
  return useMemo(
    () => sortedCards(cards, sort, sort === "recentlyDone" ? records.latestStepAtByDeedId(memberId) : new Map()),
    [cards, sort, records, memberId],
  );
}

const planColumnsAt: ColumnsAt = (context) => (deed) => planColumnOf(deed, context.now);
const dayColumnsAt: ColumnsAt = (context) => (deed) => dayColumnOf(deed, context);

export function usePlanCards(memberId: string, view: CatalogView, sort: DeedSort): DeedCard[] {
  return useBoardCards(memberId, view, sort, planColumnsAt);
}

export function useDayCards(memberId: string, view: CatalogView, sort: DeedSort): DeedCard[] {
  return useBoardCards(memberId, view, sort, dayColumnsAt);
}

export function usePlanColumns(): Entries {
  const { t } = useI18n();
  return useMemo(
    () => [
      {
        label: t("earn.plan"),
        items: [
          { value: "one-time", label: t("earn.backlog") },
          {
            label: t("choice.kind.planned"),
            items: periods.map((period) => ({ value: `planned:${period}`, label: t(`plan.due.${period}`) })),
          },
          {
            label: t("choice.kind.repeatable"),
            items: periods.map((period) => ({ value: `repeatable:${period}`, label: t(`choice.repeat.${period}`) })),
          },
        ],
      },
    ],
    [t],
  );
}

export function useDayColumns(): Entries {
  const { t } = useI18n();
  return useMemo(
    () => [
      { value: "today", label: t("earn.today") },
      { value: "tomorrow", label: t("earn.tomorrow") },
    ],
    [t],
  );
}

function KindMarkers({ deed, today }: { deed: Deed; today: Date }) {
  const { t } = useI18n();
  if (deed.repeat !== "never") {
    return <LabelledIcon icon={Repeat} label={t(`choice.repeat.${deed.repeat}`)} className="text-fg-muted" />;
  }
  if (!deed.dueOn) return null;
  const isLate = isOverdue(deed.dueOn, today);
  const label = isLate ? t("plan.overdue") : t("plan.dueOn", { date: deed.dueOn });
  return <LabelledIcon icon={Clock} label={label} className={isLate ? "text-error" : "text-fg-muted"} />;
}

interface CardStats {
  completions: number;
  pending: number;
  level: number;
  streak: number;
}

interface CardFace {
  card: DeedCard;
  payment: DeedPayment;
  today: Date;
  stats: CardStats;
  isRolled: boolean;
  color: string | undefined;
}

function CardStatsRow({ stats }: { stats: CardStats }) {
  const { t, tn } = useI18n();
  return (
    <Box flow="row" className="ml-auto inline-flex items-center gap-2 tabular-nums">
      <StreakMark streak={stats.streak} />
      <CountMark icon={Check} label={tn("earn.completions", stats.completions)} count={stats.completions} className="text-fg-muted" />
      {stats.pending !== 0 && (
        <Unit as="span" title={t("earn.pending")} className="text-accent">
          {signedCount(stats.pending)}
        </Unit>
      )}
      {stats.level > 0 && (
        <Badge variant="success" title={t("earn.level", { level: stats.level })}>
          {t("earn.levelShort", { level: stats.level })}
        </Badge>
      )}
    </Box>
  );
}

function RolledMarker() {
  const { t } = useI18n();
  return <LabelledIcon icon={Dices} label={t("earn.rolled")} className="text-accent" />;
}

function CardBody({ face }: { face: CardFace }) {
  const isDimmed = isSettled(face.card);
  return (
    <Box flow="column" width="fill" className={cn("gap-1", isDimmed && "opacity-50")}>
      <Unit as="span" className={cn("text-sm font-medium", isDimmed && "line-through")}>
        {face.card.name}
      </Unit>
      <Box flow="row" width="fill" className="inline-flex flex-wrap items-center gap-2 text-xs">
        <DeedPriceBadge price={deedPriceOf(face.card)} />
        <PaymentChip payment={face.payment} />
        <KindMarkers deed={face.card} today={face.today} />
        <EstimateMark deed={face.card} />
        <ItemTextListMarks item={face.card} />
        {face.isRolled && <RolledMarker />}
        <CardStatsRow stats={face.stats} />
      </Box>
    </Box>
  );
}

interface CardCommands {
  claim: (card: DeedCard, sign: 1 | -1) => void;
  tick: (card: DeedCard) => void;
  cross: (card: DeedCard) => void;
  unskip: (card: DeedCard) => void;
  dayScheduleEntriesOf: (card: DeedCard) => Entries;
}

interface DeedCardViewProps {
  face: CardFace;
  commands: CardCommands;
}

function SettledActions({ card, commands }: { card: DeedCard; commands: CardCommands }) {
  const { t } = useI18n();
  if (card.standing === "skipped") {
    return <IconButton variant="soft" tone="accent" label={t("plan.unskip")} icon={Undo2} onClick={() => commands.unskip(card)} />;
  }
  return (
    <Box flow="column" className="shrink-0 gap-0.5">
      <IconButton variant="soft" tone="accent" label={t("plan.claimOnce")} icon={Plus} onClick={() => commands.claim(card, 1)} />
      <IconButton variant="soft" tone="accent" label={t("plan.unclaimOnce")} icon={Minus} onClick={() => commands.claim(card, -1)} />
    </Box>
  );
}

function useExitActions(card: DeedCard): Entries {
  const { t } = useI18n();
  const crossLabel = isRepeatable(card) ? t("plan.skip") : t("plan.skipDeed");
  return useMemo(
    () => [
      { value: "tick", label: t("plan.tick"), icon: Check },
      { value: "cross", label: crossLabel, icon: X },
    ],
    [t, crossLabel],
  );
}

function OpenCardView({ face, commands }: DeedCardViewProps) {
  const { card } = face;
  return (
    <UndoableExit
      content={<CardBody face={face} />}
      actions={useExitActions(card)}
      onCommit={(action) => (action === "tick" ? commands.tick(card) : commands.cross(card))}
    />
  );
}

function DayScheduleMenu({ card, commands }: { card: DeedCard; commands: CardCommands }) {
  const { t } = useI18n();
  return (
    <DropdownMenu
      trigger={
        <IconButton
          label={t("plan.scheduleDay")}
          icon={Sun}
          data-day-schedule=""
          className={cn("shrink-0", card.doOn ? "text-warning" : "text-fg-muted")}
        />
      }
      items={commands.dayScheduleEntriesOf(card)}
    />
  );
}

function colorStripeOf(color: string | undefined) {
  return color ? { boxShadow: `inset 3px 0 0 ${color}` } : undefined;
}

function DeedCardView({ face, commands }: DeedCardViewProps) {
  return (
    <Box
      flow="row"
      width="fill"
      data-deed-card={face.card.standing}
      style={colorStripeOf(face.color)}
      className="items-center gap-1 py-1.5 pl-3 pr-1.5"
    >
      {isSettled(face.card) ? (
        <>
          <CardBody face={face} />
          <SettledActions card={face.card} commands={commands} />
        </>
      ) : (
        <OpenCardView face={face} commands={commands} />
      )}
      <DayScheduleMenu card={face.card} commands={commands} />
    </Box>
  );
}

function useCardCommands(memberId: string): CardCommands {
  const { claim } = useEarnCommands();
  const { tick, cross, unskip } = usePlanCommands(memberId);
  const dayScheduleEntriesOf = useDayScheduleEntries(memberId);
  return { claim: (card, sign) => claim(memberId, card, sign), tick, cross, unskip, dayScheduleEntriesOf };
}

interface DeedBoardProps {
  memberId: string;
  cards: readonly DeedCard[];
  sort: DeedSort;
  colorBy: ColorBy;
  columns: Entries;
  onOpen: (deed: Deed) => void;
}

function orderAfterMove(cards: readonly DeedCard[], sort: DeedSort, card: DeedCard, column: DeedColumn, index: number): number {
  return sort === "manual" ? orderAtIndex(cards, column, index, card.id) : card.order;
}

export function DeedBoard({ memberId, cards, sort, colorBy, columns, onOpen }: DeedBoardProps) {
  const { moveCard, createDeedIn } = usePlanCommands(memberId);
  const commands = useCardCommands(memberId);
  const { records, metricsOf, levelOfCompletions } = useMemberEarnings(memberId);
  const currentStreakOf = useCurrentStreakOf(memberId);
  const publications = usePublications();
  const colorOf = useItemColor(colorBy);
  const rolledDeedId = records.liveRoll(memberId)?.deedId;
  const today = useMemo(() => new Date(), []);

  const faceOf = (card: DeedCard): CardFace => {
    const { completions, pending } = metricsOf(card);
    const stats = { completions, pending, level: levelOfCompletions(completions), streak: currentStreakOf(card) };
    const isRolled = card.id === rolledDeedId;
    return { card, payment: publications.deedPaymentOf(card), today, stats, isRolled, color: colorOf(card) };
  };

  return (
    <Board
      items={cards}
      columns={columns}
      renderCard={(card) => <DeedCardView face={faceOf(card)} commands={commands} />}
      onMove={(card, column, index) =>
        moveCard(card, column as DeedColumn, orderAfterMove(cards, sort, card, column as DeedColumn, index))
      }
      onOpen={onOpen}
      onCreate={(column, name) => createDeedIn(column as DeedColumn, name)}
    />
  );
}
