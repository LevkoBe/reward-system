import { useMemo, useState } from "react";
import { Box, Button, type Entries } from "@levkobe/c7one-dev";
import { Board } from "@levkobe/c7one-dev/dnd";
import { useBacklogCommands, useEarnCommands } from "../commands/commands";
import { useRows, type Deed } from "../data/data";
import { backlogCards, type BacklogCard } from "../derived/derived";
import { useI18n } from "../i18n/i18n";
import { CategoryShadedItem } from "../look/look";
import {
  plannedBacklogColumns,
  type BacklogColumn,
  type PlannedBacklogColumn,
} from "../rules/rules";
import { PromoteDialog } from "./PromoteDialog";
import { useCurrency } from "./useCurrency";

interface BacklogBoardProps {
  canMove: boolean;
  onClaim?: (deed: Deed) => void;
}

function BacklogCardBody({
  card,
  onClaim,
}: {
  card: BacklogCard;
  onClaim?: (deed: Deed) => void;
}) {
  const { t } = useI18n();
  const { amount } = useCurrency();
  const claimButton = onClaim && card.column === "next" && (
    <Button size="sm" onClick={() => onClaim(card)}>
      {t("backlog.claim")}
    </Button>
  );
  return (
    <CategoryShadedItem
      categoryId={card.categoryId}
      value={card.bills}
      description={amount(card.bills)}
      trailing={claimButton}
    >
      {card.name}
    </CategoryShadedItem>
  );
}

function BacklogBoard({ canMove, onClaim }: BacklogBoardProps) {
  const { t } = useI18n();
  const deeds = useRows("deeds");
  const { moveBacklogDeed, promote } = useBacklogCommands();
  const [promotedDeed, setPromotedDeed] = useState<Deed>();
  const cards = useMemo(
    () => backlogCards(deeds.filter((deed) => !deed.archived)),
    [deeds],
  );
  const columns = useMemo((): Entries => {
    const columnOf = (column: BacklogColumn) => ({
      value: column,
      label: t(`choice.boardColumn.${column}`),
    });
    return [
      {
        label: t("backlog.planning"),
        items: plannedBacklogColumns.map(columnOf),
      },
      columnOf("promote"),
    ];
  }, [t]);

  const move = (card: BacklogCard, toColumn: string) => {
    if (toColumn === "promote") setPromotedDeed(card);
    else moveBacklogDeed(card, toColumn as PlannedBacklogColumn);
  };

  return (
    <Box flow="column" width="fill" height="fill" className="px-6 pb-6">
      <Board
        items={cards}
        columns={columns}
        disabled={!canMove}
        onMove={move}
        renderCard={(card) => <BacklogCardBody card={card} onClaim={onClaim} />}
      />
      <PromoteDialog
        deed={promotedDeed}
        onPromote={promote}
        onClose={() => setPromotedDeed(undefined)}
      />
    </Box>
  );
}

export function BacklogTab({ memberId }: { memberId: string }) {
  const { claim } = useEarnCommands();
  return (
    <BacklogBoard
      canMove={false}
      onClaim={(deed) => claim(memberId, deed, 1)}
    />
  );
}

export function BacklogPlanningTab() {
  return <BacklogBoard canMove />;
}
