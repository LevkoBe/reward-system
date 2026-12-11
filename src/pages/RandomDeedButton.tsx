import { useState } from "react";
import { Dices } from "lucide-react";
import { Body, Box, Button, Icon, Modal } from "@levkobe/c7one-dev";
import { useEarnCommands, useRollBonus } from "../commands/commands";
import type { Deed } from "../data/data";
import { isPublic, type DeedCard } from "../derived/derived";
import { useI18n } from "../i18n/i18n";
import { DeedPriceBadge } from "./DeedPriceBadge";
import { useCoins } from "./useCoins";

function isRollable(card: DeedCard): boolean {
  return card.standing === "open" && isPublic(card);
}

export function RandomDeedButton({ memberId, cards }: { memberId: string; cards: readonly DeedCard[] }) {
  const { t } = useI18n();
  const coins = useCoins();
  const { roll } = useEarnCommands();
  const rollBonus = useRollBonus();
  const [rolledDeed, setRolledDeed] = useState<Deed>();
  const rollableCards = cards.filter(isRollable);
  const rollAgain = () => setRolledDeed(roll(memberId, rollableCards));

  return (
    <>
      <Button variant="secondary" size="sm" disabled={rollableCards.length === 0} onClick={rollAgain}>
        <Icon icon={Dices} />
        {t("earn.roll")}
      </Button>
      <Modal
        open={rolledDeed !== undefined}
        onOpenChange={(open) => !open && setRolledDeed(undefined)}
        title={rolledDeed?.name}
        description={t("earn.rolled")}
        footer={
          <Button variant="secondary" onClick={rollAgain}>
            <Icon icon={Dices} />
            {t("earn.reroll")}
          </Button>
        }
      >
        {rolledDeed && (
          <Box flow="row" className="c7-align gap-2">
            <Body>{t("earn.rollPays")}</Body>
            <DeedPriceBadge coin={rolledDeed.coin} status="public" />
          </Box>
        )}
        {rollBonus.count > 0 && <Body>{t("earn.rollBonus", { amount: coins.price(rollBonus) })}</Body>}
      </Modal>
    </>
  );
}
