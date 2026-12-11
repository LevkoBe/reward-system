import { useMemo } from "react";
import { Check, Clock, Coins, Dices, Eye, Minus, Plus, Repeat, X } from "lucide-react";
import { Badge, Box, cn, Icon, IconButton, UndoableExit, Unit, type Entries, type IconSource } from "@levkobe/c7one-dev";
import { Board } from "@levkobe/c7one-dev/dnd";
import { useEarnCommands, usePlanCommands, usePublications } from "../commands/commands";
import { useRows, type Deed } from "../data/data";
import {
  deedCards,
  isOverdue,
  isUnderAnyPickedCategory,
  isRepeatingInPlan,
  orderAtIndex,
  targetIdOf,
  type DeedCard,
  type DeedColumn,
  type ItemStatus,
} from "../derived/derived";
import { useI18n } from "../i18n/i18n";
import { periods } from "../rules/rules";
import { StatusTag } from "./StatusTag";
import { useCurrency } from "./useCurrency";
import { useMemberEarnings } from "./useMemberEarnings";

export function useDeedCards(memberId: string, categoryIds: readonly string[]): DeedCard[] {
  const { deedsInView, standingOfDeed } = useMemberEarnings(memberId);
  const categories = useRows("categories");
  return useMemo(() => {
    const isShown = (deed: Deed) =>
      !deed.archived && isUnderAnyPickedCategory(deed.categoryId, categoryIds, categories);
    return deedCards(deedsInView.filter(isShown), standingOfDeed, new Date());
  }, [deedsInView, standingOfDeed, categoryIds, categories]);
}

export function useBacklogColumns(): Entries {
  const { t } = useI18n();
  return useMemo(
    () => [
      {
        label: t("earn.backlog"),
        items: [
          {
            label: t("earn.important"),
            items: [
              { value: "important-urgent", label: t("earn.urgent") },
              { value: "important-not-urgent", label: t("earn.notUrgent") },
            ],
          },
          {
            label: t("earn.notImportant"),
            items: [
              { value: "not-important-urgent", label: t("earn.urgent") },
              { value: "not-important-not-urgent", label: t("earn.notUrgent") },
            ],
          },
        ],
      },
    ],
    [t],
  );
}

export function usePlanColumns(): Entries {
  const { t } = useI18n();
  return useMemo(
    () => [
      {
        label: t("earn.plan"),
        items: [
          { value: "one-time", label: t("choice.kind.one-time") },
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

export function useDoneColumns(): Entries {
  const { t } = useI18n();
  return useMemo(
    () => [
      { value: "finished", label: t("plan.finished") },
      { value: "hidden", label: t("plan.hidden") },
    ],
    [t],
  );
}

function PriceOrStatus({ bills, status }: { bills: number; status: ItemStatus }) {
  const { amount } = useCurrency();
  if (status !== "public") return <StatusTag status={status} />;
  return (
    <Badge variant="neutral" title={amount(bills)}>
      {bills}
      <Icon icon={Coins} className="size-3" />
    </Badge>
  );
}

function LabelledIcon({ icon, label, className }: { icon: IconSource; label: string; className: string }) {
  return (
    <Unit as="span" role="img" aria-label={label} title={label} className={cn("inline-flex", className)}>
      <Icon icon={icon} className="size-3.5" />
    </Unit>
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
}

interface CardFace {
  card: DeedCard;
  status: ItemStatus;
  today: Date;
  stats: CardStats;
  isRolled: boolean;
}

function CardStatsRow({ stats }: { stats: CardStats }) {
  const { t, tn } = useI18n();
  const completionsText = tn("earn.completions", stats.completions);
  return (
    <Box flow="row" className="ml-auto inline-flex items-center gap-2 tabular-nums">
      <Unit as="span" title={completionsText} aria-label={completionsText} className="inline-flex items-center gap-0.5 text-fg-muted">
        <Icon icon={Check} className="size-3" />
        {stats.completions}
      </Unit>
      {stats.pending !== 0 && (
        <Unit as="span" title={t("earn.pending")} className="text-accent">
          {stats.pending > 0 ? `+${stats.pending}` : `−${Math.abs(stats.pending)}`}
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
  return (
    <Box flow="column" width="fill" className="gap-1">
      <Unit as="span" className="text-sm font-medium">
        {face.card.name}
      </Unit>
      <Box flow="row" width="fill" className="inline-flex flex-wrap items-center gap-2 text-xs">
        <PriceOrStatus bills={face.card.bills} status={face.status} />
        <KindMarkers deed={face.card} today={face.today} />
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
  unhide: (card: DeedCard) => void;
}

interface DeedCardViewProps {
  face: CardFace;
  commands: CardCommands;
}

function SettledActions({ card, commands }: { card: DeedCard; commands: CardCommands }) {
  const { t } = useI18n();
  if (card.standing === "hidden") {
    return <IconButton variant="soft" tone="accent" label={t("plan.showAgain")} icon={Eye} onClick={() => commands.unhide(card)} />;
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
  const crossLabel = isRepeatingInPlan(card) ? t("plan.skip") : t("plan.hide");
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
      className={cn(card.standing === "skipped" && "opacity-50")}
    />
  );
}

function isSettled(card: DeedCard): boolean {
  return card.standing === "finished" || card.standing === "hidden";
}

function DeedCardView({ face, commands }: DeedCardViewProps) {
  return (
    <Box flow="row" width="fill" data-deed-card={face.card.standing} className="items-center gap-2 py-1.5 pl-3 pr-1.5">
      {isSettled(face.card) ? (
        <>
          <CardBody face={face} />
          <SettledActions card={face.card} commands={commands} />
        </>
      ) : (
        <OpenCardView face={face} commands={commands} />
      )}
    </Box>
  );
}

function useCardCommands(memberId: string): CardCommands {
  const { claim } = useEarnCommands();
  const { tick, cross, unhide } = usePlanCommands(memberId);
  return { claim: (card, sign) => claim(memberId, card, sign), tick, cross, unhide };
}

interface DeedBoardProps {
  memberId: string;
  cards: readonly DeedCard[];
  columns: Entries;
  onOpen: (deed: Deed) => void;
  onCreate?: (column: string, name: string) => void;
}

export function DeedBoard({ memberId, cards, columns, onOpen, onCreate }: DeedBoardProps) {
  const { moveCard } = usePlanCommands(memberId);
  const commands = useCardCommands(memberId);
  const { records, metricsOf, levelOfCompletions } = useMemberEarnings(memberId);
  const publications = usePublications();
  const rolledDeedId = records.liveRoll(memberId)?.deedId;
  const today = useMemo(() => new Date(), []);

  const faceOf = (card: DeedCard): CardFace => {
    const { completions, pending } = metricsOf(card);
    const stats = { completions, pending, level: levelOfCompletions(completions) };
    const isRolled = targetIdOf(card) === rolledDeedId;
    return { card, status: publications.statusOf(card), today, stats, isRolled };
  };

  return (
    <Board
      items={cards}
      columns={columns}
      renderCard={(card) => <DeedCardView face={faceOf(card)} commands={commands} />}
      onMove={(card, column, index) =>
        moveCard(card, column as DeedColumn, orderAtIndex(cards, column as DeedColumn, index, card.id))
      }
      onOpen={onOpen}
      onCreate={onCreate}
    />
  );
}
