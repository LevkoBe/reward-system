import { useState } from "react";
import { Dices } from "lucide-react";
import { DynamicIcon, type IconName } from "lucide-react/dynamic";
import { Body, Box, Button, Icon, Item, Modal } from "@levkobe/c7one-dev";
import { useEarnCommands, useRollBonus } from "../commands/commands";
import { useRows, type Deed } from "../data/data";
import { deedPriceOf, isBankFunded, type DeedCard } from "../derived/derived";
import { useI18n } from "../i18n/i18n";
import { useCategoryColors } from "../look/look";
import { CoinBadge } from "./CoinBadge";
import { ExamplesList } from "./ItemExamples";
import { useCoins } from "./useCoins";

function isRollable(card: DeedCard): boolean {
  return card.standing === "open" && isBankFunded(card);
}

function RolledDeed({ deed }: { deed: Deed }) {
  const { t } = useI18n();
  const coins = useCoins();
  const rollBonus = useRollBonus();
  const colors = useCategoryColors();
  const category = useRows("categories").find((row) => row.id === deed.categoryId);
  const categoryIcon = category && (
    <DynamicIcon name={category.icon as IconName} style={{ color: colors.colorOf(category.id) }} className="size-5" />
  );
  return (
    <Box flow="column" width="fill" data-rolled-deed="" className="gap-3">
      <Item
        width="fill"
        icon={categoryIcon}
        description={category?.name}
        trailing={<CoinBadge price={deedPriceOf(deed)} />}
        className="c7-round c7-border px-3 py-2"
      >
        {deed.name}
      </Item>
      {deed.examples && <ExamplesList examples={deed.examples} />}
      {rollBonus.count > 0 && <Body>{t("earn.rollBonus", { amount: coins.price(rollBonus) })}</Body>}
    </Box>
  );
}

export function RandomDeedButton({ memberId, cards }: { memberId: string; cards: readonly DeedCard[] }) {
  const { t } = useI18n();
  const { roll } = useEarnCommands();
  const [rolledDeed, setRolledDeed] = useState<Deed>();
  const [isOpen, setIsOpen] = useState(false);
  const rollableCards = cards.filter(isRollable);
  const rollAgain = () => {
    setRolledDeed(roll(memberId, rollableCards));
    setIsOpen(true);
  };

  return (
    <>
      <Button variant="secondary" size="sm" disabled={rollableCards.length === 0} onClick={rollAgain}>
        <Icon icon={Dices} />
        {t("earn.roll")}
      </Button>
      <Modal
        open={isOpen && rolledDeed !== undefined}
        onOpenChange={setIsOpen}
        title={t("earn.rolled")}
        footer={
          <Button variant="secondary" onClick={rollAgain}>
            <Icon icon={Dices} />
            {t("earn.reroll")}
          </Button>
        }
      >
        {rolledDeed && <RolledDeed deed={rolledDeed} />}
      </Modal>
    </>
  );
}
