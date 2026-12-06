import { useMemo, useState } from "react";
import { Box, Item, Surface, type Entries } from "@levkobe/c7one-dev";
import { Board } from "@levkobe/c7one-dev/dnd";
import { useIdeaCommands } from "../commands/commands";
import { NewRecordForm, useRows, type Idea } from "../data/data";
import { ideaCards, memberName, type IdeaCard } from "../derived/derived";
import { useI18n } from "../i18n/i18n";
import { ideaColumns } from "../rules/rules";
import { PriceIdeaDialog } from "./PriceIdeaDialog";
import { useCurrency } from "./useCurrency";

const ideaFields = ["name", "proposedPrice", "note"] as const;

function useMemberNameById(): Map<string, string> {
  const members = useRows("members");
  const profiles = useRows("profiles");
  return useMemo(() => new Map(members.map((member) => [member.id, memberName(member, profiles)])), [members, profiles]);
}

function IdeasBoard({ canMove }: { canMove: boolean }) {
  const { t } = useI18n();
  const ideas = useRows("ideas");
  const reviews = useRows("reviews");
  const { amount, approximateMoney } = useCurrency();
  const memberNameById = useMemberNameById();
  const { priceIdea, declineIdea } = useIdeaCommands();
  const [pricedIdea, setPricedIdea] = useState<Idea>();
  const cards = useMemo(() => ideaCards(ideas, reviews), [ideas, reviews]);
  const columns = useMemo(
    (): Entries => ideaColumns.map((column) => ({ value: column, label: t(`choice.ideaColumn.${column}`) })),
    [t],
  );
  const renderCard = (card: IdeaCard) => {
    const proposerName = memberNameById.get(card.memberId);
    const price = card.proposedPrice;
    return (
      <Item
        description={proposerName && t("ideas.by", { name: proposerName })}
        trailing={price !== undefined && `${amount(price)} ${approximateMoney(price)}`}
      >
        {card.name}
      </Item>
    );
  };

  const move = (card: IdeaCard, toColumn: string) => {
    if (card.column !== "proposed") return;
    if (toColumn === "priced") setPricedIdea(card);
    if (toColumn === "declined") declineIdea(card);
  };

  return (
    <>
      <Board
        items={cards}
        columns={columns}
        disabled={!canMove}
        onMove={move}
        renderCard={renderCard}
      />
      <PriceIdeaDialog idea={pricedIdea} onPrice={priceIdea} onClose={() => setPricedIdea(undefined)} />
    </>
  );
}

export function IdeasTab({ memberId }: { memberId: string }) {
  const { t } = useI18n();
  return (
    <Box flow="column" width="fill" height="fill" className="gap-4 px-6 pb-6">
      <Surface elevated width="fill<28rem" title={t("ideas.new")}>
        <NewRecordForm table="ideas" fields={ideaFields} defaults={{ memberId }} submit={t("ideas.propose")} />
      </Surface>
      <IdeasBoard canMove={false} />
    </Box>
  );
}

export function IdeasPricingTab() {
  return (
    <Box flow="column" width="fill" height="fill" className="px-6 pb-6">
      <IdeasBoard canMove />
    </Box>
  );
}
