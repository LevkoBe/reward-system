import { useMemo, useState, type KeyboardEvent } from "react";
import { Check, Clock, Coins, Eye, Minus, Plus, Repeat, X } from "lucide-react";
import { Badge, Box, cn, Icon, IconButton, Input, UndoableExit, Unit, type Entries, type IconSource } from "@levkobe/c7one-dev";
import { Board } from "@levkobe/c7one-dev/dnd";
import { useEarnCommands, usePlanCommands, usePublications } from "../commands/commands";
import type { Deed } from "../data/data";
import {
  deedCards,
  isOverdue,
  isRepeatingInPlan,
  orderAtIndex,
  type DeedCard,
  type DeedColumn,
  type ItemStatus,
} from "../derived/derived";
import { useI18n } from "../i18n/i18n";
import { periods } from "../rules/rules";
import { StatusTag } from "./StatusTag";
import { useCurrency } from "./useCurrency";
import { useMemberEarnings } from "./useMemberEarnings";

export function useDeedCards(memberId: string): DeedCard[] {
  const { deedsInView, standingOfDeed } = useMemberEarnings(memberId);
  return useMemo(
    () => deedCards(deedsInView.filter((deed) => !deed.archived), standingOfDeed, new Date()),
    [deedsInView, standingOfDeed],
  );
}

export function useBacklogColumns(): Entries {
  const { t } = useI18n();
  return useMemo(() => [{ value: "backlog", label: t("earn.backlog") }], [t]);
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

function CardBody({ card, status, today }: { card: DeedCard; status: ItemStatus; today: Date }) {
  return (
    <Box flow="column" width="fill" className="gap-1">
      <Unit as="span" className="text-sm font-medium">
        {card.name}
      </Unit>
      <Box flow="row" width="fill" className="inline-flex flex-wrap items-center gap-2 text-xs">
        <PriceOrStatus bills={card.bills} status={status} />
        <KindMarkers deed={card} today={today} />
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
  card: DeedCard;
  status: ItemStatus;
  today: Date;
  commands: CardCommands;
}

function SettledActions({ card, commands }: Pick<DeedCardViewProps, "card" | "commands">) {
  const { t } = useI18n();
  if (card.standing === "hidden") {
    return <IconButton variant="soft" label={t("plan.showAgain")} icon={Eye} onClick={() => commands.unhide(card)} />;
  }
  return (
    <Box flow="column" className="shrink-0 gap-0.5">
      <IconButton variant="soft" label={t("plan.claimOnce")} icon={Plus} onClick={() => commands.claim(card, 1)} />
      <IconButton variant="soft" label={t("plan.unclaimOnce")} icon={Minus} onClick={() => commands.claim(card, -1)} />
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

function OpenCardView({ card, status, today, commands }: DeedCardViewProps) {
  return (
    <UndoableExit
      content={<CardBody card={card} status={status} today={today} />}
      actions={useExitActions(card)}
      onCommit={(action) => (action === "tick" ? commands.tick(card) : commands.cross(card))}
      className={cn(card.standing === "skipped" && "opacity-50")}
    />
  );
}

function isSettled(card: DeedCard): boolean {
  return card.standing === "finished" || card.standing === "hidden";
}

function DeedCardView(props: DeedCardViewProps) {
  return (
    <Box flow="row" width="fill" data-deed-card={props.card.standing} className="items-center gap-2 py-1.5 pl-3 pr-1.5">
      {isSettled(props.card) ? (
        <>
          <CardBody card={props.card} status={props.status} today={props.today} />
          <SettledActions card={props.card} commands={props.commands} />
        </>
      ) : (
        <OpenCardView {...props} />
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
}

export function DeedBoard({ memberId, cards, columns, onOpen }: DeedBoardProps) {
  const { moveCard } = usePlanCommands(memberId);
  const commands = useCardCommands(memberId);
  const publications = usePublications();
  const today = useMemo(() => new Date(), []);

  return (
    <Board
      items={cards}
      columns={columns}
      renderCard={(card) => <DeedCardView card={card} status={publications.statusOf(card)} today={today} commands={commands} />}
      onMove={(card, column, index) =>
        moveCard(card, column as DeedColumn, orderAtIndex(cards, column as DeedColumn, index, card.id))
      }
      onOpen={onOpen}
    />
  );
}

export function BacklogQuickAdd({ memberId }: { memberId: string }) {
  const { t } = useI18n();
  const { createBacklogDeed } = usePlanCommands(memberId);
  const [name, setName] = useState("");
  const addOnEnter = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key !== "Enter" || !name.trim()) return;
    createBacklogDeed(name.trim());
    setName("");
  };
  return (
    <Input
      value={name}
      placeholder={t("backlog.add")}
      aria-label={t("backlog.add")}
      onChange={(event) => setName(event.target.value)}
      onKeyDown={addOnEnter}
      width="fill"
    />
  );
}
