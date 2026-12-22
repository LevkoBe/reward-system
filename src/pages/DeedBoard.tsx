import { useMemo, useState } from "react";
import { Check, Clock, Dices, Minus, Pencil, Plus, Repeat, Send, SkipForward, Undo2, X, type LucideIcon } from "lucide-react";
import { Badge, Box, cn, IconButton, UndoableExit, Unit, useLibI18n, type Entries } from "@levkobe/c7one-dev";
import { cronText } from "@levkobe/c7one-dev/data";
import { Board } from "@levkobe/c7one-dev/dnd";
import { useEarnCommands, usePasteDeeds, usePlanCommands, usePublications } from "../commands/commands";
import { scheduleParts, useRows, type Deed } from "../data/data";
import {
  catalogItemFilter,
  deedCards,
  deedPriceOf,
  draftDeedFieldsFor,
  isDraftDeed,
  isOverdue,
  isSettled,
  isRepeatable,
  orderAtIndex,
  revocableMissClaimsThisPeriod,
  sortedCards,
  type DeedCard,
  type DeedColumn,
  type DeedPayment,
} from "../derived/derived";
import { useI18n } from "../i18n/i18n";
import { useItemColor } from "../look/look";
import { duePeriods, repeatingKinds, type ColorBy, type DeedSort } from "../rules/rules";
import type { CatalogView } from "./catalogView";
import { DeedPriceBadge } from "./DeedPriceBadge";
import { DeedSteps } from "./DeedSteps";
import { EstimateMark } from "./EstimateMark";
import { ItemTextListMarks } from "./ItemTextLists";
import { LabelledIcon } from "./LabelledIcon";
import { PaymentChip } from "./PaymentChip";
import { PublishDeedDialog } from "./PublishDeedDialog";
import { ScheduleDialog } from "./ScheduleDialog";
import { signedCount } from "./signedCount";
import { StarBonusBadge } from "./StarBonusBadge";
import { StreakBadge } from "./StreakMarks";
import { useDeedProgress, useDeedTodoCopy } from "./deedClipboard";
import { useCurrentStreakOf, useMemberEarnings } from "./useMemberEarnings";

export function useDeedCards(memberId: string, view: CatalogView, sort: DeedSort): DeedCard[] {
  const { worksheet, standingOfDeed, standingContext, records } = useMemberEarnings(memberId);
  const categories = useRows("categories");
  const cards = useMemo(() => {
    const isShown = catalogItemFilter({ categoryIds: view.categoryIds, tags: view.tags }, categories, "earn");
    return deedCards(worksheet.filter(isShown), standingOfDeed, standingContext.now);
  }, [worksheet, standingOfDeed, standingContext, view.categoryIds, view.tags, categories]);
  return useMemo(
    () => sortedCards(cards, sort, sort === "recentlyDone" ? records.latestStepAtByDeedId(memberId) : new Map()),
    [cards, sort, records, memberId],
  );
}

function useDeedColumns(): Entries {
  const { t } = useI18n();
  return useMemo(
    () => [
      {
        label: t("earn.plan"),
        items: [
          { value: "one-time", label: t("earn.backlog") },
          {
            label: t("choice.kind.planned"),
            items: duePeriods.map((duePeriod) => ({ value: `planned:${duePeriod}`, label: t(`plan.due.${duePeriod}`) })),
          },
          {
            label: t("choice.kind.repeatable"),
            items: repeatingKinds.map((repeatingKind) => ({
              value: `repeatable:${repeatingKind}`,
              label: t(`choice.repeat.${repeatingKind}`),
            })),
          },
        ],
      },
    ],
    [t],
  );
}

function KindMarkers({ deed, today }: { deed: Deed; today: Date }) {
  const { t } = useI18n();
  const libI18n = useLibI18n();
  if (deed.repeat !== "never") {
    const scheduleText = deed.repeat === "custom" ? cronText(deed.schedule, libI18n, scheduleParts) : null;
    const label = scheduleText ?? t(`choice.repeat.${deed.repeat}`);
    return <LabelledIcon icon={Repeat} label={label} className="text-fg-muted" />;
  }
  if (!deed.dueOn) return null;
  const isLate = isOverdue(deed.dueOn, today);
  const label = isLate ? t("plan.overdue") : t("plan.dueOn", { date: deed.dueOn });
  return <LabelledIcon icon={Clock} label={label} className={isLate ? "text-error" : "text-fg-muted"} />;
}

interface CardStats {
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
}

function CardStatsRow({ stats }: { stats: CardStats }) {
  const { t } = useI18n();
  return (
    <Box flow="row" className="ml-auto inline-flex items-center gap-2 tabular-nums">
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
      {stats.streak > 0 && <StreakBadge streak={stats.streak} />}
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
        {face.card.starred && !isDimmed && <StarBonusBadge />}
        <PaymentChip payment={face.payment} />
        <KindMarkers deed={face.card} today={face.today} />
        <EstimateMark deed={face.card} />
        <ItemTextListMarks item={{ examples: face.card.examples }} />
        {face.isRolled && <RolledMarker />}
        <CardStatsRow stats={face.stats} />
      </Box>
    </Box>
  );
}

interface CardCommands {
  claim: (card: DeedCard, sign: 1 | -1) => void;
  tick: (card: DeedCard) => void;
  miss: (card: DeedCard) => void;
  unmiss: (card: DeedCard) => void;
  skip: (card: DeedCard) => void;
  unskip: (card: DeedCard) => void;
  setStepTicked: (card: DeedCard, step: string, isTicked: boolean) => void;
  addSteps: (card: DeedCard, steps: readonly string[]) => void;
}

interface CardAction {
  value: string;
  label: string;
  icon: LucideIcon;
  place: "card" | "menu";
  run: () => void;
}

function skipLabelKey(card: DeedCard) {
  return isRepeatable(card) ? "plan.skip" : "plan.skipDeed";
}

function useCardActions(commands: CardCommands, canUnmiss: (card: DeedCard) => boolean): (card: DeedCard) => CardAction[] {
  const { t } = useI18n();
  return (card) => {
    if (card.standing === "skipped") {
      return [{ value: "unskip", label: t("plan.unskip"), icon: Undo2, place: "card", run: () => commands.unskip(card) }];
    }
    if (card.standing === "missed") {
      if (!canUnmiss(card)) return [];
      return [{ value: "unmiss", label: t("plan.unmiss"), icon: Undo2, place: "card", run: () => commands.unmiss(card) }];
    }
    if (isSettled(card)) {
      return [
        { value: "claimOnce", label: t("plan.claimOnce"), icon: Plus, place: "card", run: () => commands.claim(card, 1) },
        { value: "unclaimOnce", label: t("plan.unclaimOnce"), icon: Minus, place: "card", run: () => commands.claim(card, -1) },
      ];
    }
    return [
      { value: "tick", label: t("plan.tick"), icon: Check, place: "card", run: () => commands.tick(card) },
      { value: "miss", label: t("plan.miss"), icon: X, place: "card", run: () => commands.miss(card) },
      { value: "skip", label: t(skipLabelKey(card)), icon: SkipForward, place: "menu", run: () => commands.skip(card) },
    ];
  };
}

function SettledActions({ actions }: { actions: readonly CardAction[] }) {
  return (
    <Box flow="column" className="shrink-0 gap-0.5">
      {actions.map((action) => (
        <IconButton key={action.value} variant="soft" tone="accent" label={action.label} icon={action.icon} onClick={action.run} />
      ))}
    </Box>
  );
}

interface CardMenuHandlers {
  onOpen: (deed: Deed) => void;
  onPublish: (deed: Deed) => void;
}

function useCardMenu(actionsOf: (card: DeedCard) => CardAction[], { onOpen, onPublish }: CardMenuHandlers): (card: DeedCard) => Entries {
  const { t } = useI18n();
  return (card) => [
    ...actionsOf(card).map((action) => ({ label: action.label, icon: action.icon, onSelect: action.run })),
    "-",
    { label: t("item.edit.deeds"), icon: Pencil, onSelect: () => onOpen(card) },
    ...(isDraftDeed(card) ? [{ label: t("publish.menu"), icon: Send, onSelect: () => onPublish(card) }] : []),
  ];
}

interface DeedCardViewProps {
  face: CardFace;
  actions: readonly CardAction[];
}

function OpenCardView({ face, actions }: DeedCardViewProps) {
  const exitEntries = actions.map(({ value, label, icon }) => ({ value, label, icon }));
  return (
    <UndoableExit
      content={<CardBody face={face} />}
      actions={exitEntries}
      onCommit={(value) => actions.find((action) => action.value === value)?.run()}
    />
  );
}

function DeedCardView({ face, actions }: DeedCardViewProps) {
  return (
    <Box
      flow="row"
      width="fill"
      data-deed-card={face.card.standing}
      className="items-center gap-1 py-1.5 pl-3 pr-1.5"
    >
      {isSettled(face.card) ? (
        <>
          <CardBody face={face} />
          <SettledActions actions={actions} />
        </>
      ) : (
        <OpenCardView face={face} actions={actions} />
      )}
    </Box>
  );
}

function useCardCommands(memberId: string): CardCommands {
  const { claim, setStepTicked } = useEarnCommands();
  const { tick, miss, unmiss, skip, unskip, addSteps } = usePlanCommands(memberId);
  return {
    claim: (card, sign) => claim(memberId, card, sign),
    tick,
    miss,
    unmiss,
    skip,
    unskip,
    addSteps,
    setStepTicked: (card, step, isTicked) => setStepTicked(memberId, card, step, isTicked),
  };
}

interface DeedBoardProps {
  memberId: string;
  cards: readonly DeedCard[];
  sort: DeedSort;
  colorBy: ColorBy;
  areDetailsShown: boolean;
  onOpen: (deed: Deed) => void;
}

const customColumn: DeedColumn = "repeatable:custom";

function useScheduleRequest() {
  const [placeWithSchedule, setPlaceWithSchedule] = useState<(schedule: string) => void>();
  const placeIn = (column: string, place: (column: DeedColumn, schedule?: string) => void, knownSchedule?: string) => {
    const target = column as DeedColumn;
    if (target === customColumn && knownSchedule === undefined) setPlaceWithSchedule(() => (schedule: string) => place(target, schedule));
    else place(target, knownSchedule);
  };
  const dialog = <ScheduleDialog placeWithSchedule={placeWithSchedule} onClose={() => setPlaceWithSchedule(undefined)} />;
  return { placeIn, dialog };
}

function orderAfterMove(cards: readonly DeedCard[], sort: DeedSort, card: DeedCard, column: DeedColumn, index: number): number {
  return sort === "manual" ? orderAtIndex(cards, column, index, card.id) : card.order;
}

export function DeedBoard({ memberId, cards, sort, colorBy, areDetailsShown, onOpen }: DeedBoardProps) {
  const { moveCard, createDeedIn } = usePlanCommands(memberId);
  const commands = useCardCommands(memberId);
  const columns = useDeedColumns();
  const earnings = useMemberEarnings(memberId);
  const { records, metricsOf, levelOfCompletions, standingContext } = earnings;
  const progress = useDeedProgress(memberId, earnings);
  const currentStreakOf = useCurrentStreakOf(memberId);
  const publications = usePublications();
  const colorOf = useItemColor(colorBy);
  const rolledDeedId = records.liveRoll(memberId)?.deedId;

  const canUnmiss = (card: DeedCard) => revocableMissClaimsThisPeriod(card, standingContext).length > 0;
  const actionsOf = useCardActions(commands, canUnmiss);
  const [publishedDeed, setPublishedDeed] = useState<Deed>();
  const cardMenu = useCardMenu(actionsOf, { onOpen, onPublish: setPublishedDeed });
  const copyDeeds = useDeedTodoCopy(progress);
  const pasteDeeds = usePasteDeeds();
  const scheduleRequest = useScheduleRequest();

  const stepsOf = (card: DeedCard) => {
    const isOwnDeed = card.ownerId === memberId;
    if (!card.steps?.length && !isOwnDeed) return null;
    return (
      <DeedSteps
        steps={card.steps ?? []}
        tickedSteps={progress.tickedStepsOf(card)}
        onTickedChange={(step, isTicked) => commands.setStepTicked(card, step, isTicked)}
        onStepsAdd={isOwnDeed ? (steps) => commands.addSteps(card, steps) : undefined}
      />
    );
  };

  const faceOf = (card: DeedCard): CardFace => {
    const { completions, pending } = metricsOf(card);
    const stats = { pending, level: levelOfCompletions(completions), streak: currentStreakOf(card) };
    const isRolled = card.id === rolledDeedId;
    return { card, payment: publications.deedPaymentOf(card), today: standingContext.now, stats, isRolled };
  };

  return (
    <>
      <Board
        items={cards}
        columns={columns}
        renderCard={(card) => <DeedCardView face={faceOf(card)} actions={actionsOf(card).filter((action) => action.place === "card")} />}
        renderCardDetails={stepsOf}
        cardTone={colorOf}
        cardMenu={cardMenu}
        areDetailsShown={areDetailsShown}
        onMove={(card, column, index) =>
          scheduleRequest.placeIn(
            column,
            (target, schedule) => moveCard(card, target, orderAfterMove(cards, sort, card, target, index), schedule),
            card.schedule,
          )
        }
        onOpen={onOpen}
        onCreate={(column, name) =>
          scheduleRequest.placeIn(column, (target, schedule) => createDeedIn(target, name, schedule))
        }
        onCopy={copyDeeds}
        onPaste={(column, text) =>
          scheduleRequest.placeIn(column, (target, schedule) =>
            pasteDeeds(text, { column: target, schedule, ownership: draftDeedFieldsFor(memberId) }),
          )
        }
      />
      <PublishDeedDialog deed={publishedDeed} onClose={() => setPublishedDeed(undefined)} />
      {scheduleRequest.dialog}
    </>
  );
}
