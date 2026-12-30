import type { ReactNode } from "react";
import { Box, Button, Collection, Item, Surface } from "@levkobe/c7one-dev";
import { useGiftCommands, useGiftRecords } from "../commands/commands";
import type { Gift } from "../data/data";
import { useI18n } from "../i18n/i18n";
import { useGiftText } from "./useGiftText";

interface GiftListProps {
  title: string;
  gifts: Gift[];
  renderGift: (gift: Gift) => ReactNode;
}

function GiftList({ title, gifts, renderGift }: GiftListProps) {
  if (gifts.length === 0) return null;
  return (
    <Surface elevated width="fill<40rem" title={title}>
      <Collection items={gifts} keyExtractor={(gift) => gift.id} renderItem={renderGift} />
    </Surface>
  );
}

function GiftAnswerButtons({ gift }: { gift: Gift }) {
  const { t } = useI18n();
  const { answerGift } = useGiftCommands();
  return (
    <Box flow="row" className="gap-2">
      <Button size="sm" onClick={() => answerGift(gift, "accepted")}>
        {t("gifts.accept")}
      </Button>
      <Button size="sm" variant="ghost" onClick={() => answerGift(gift, "declined")}>
        {t("gifts.decline")}
      </Button>
    </Box>
  );
}

export function PendingGifts({ memberId }: { memberId: string }) {
  const { t } = useI18n();
  const records = useGiftRecords();
  const text = useGiftText();
  return (
    <Box flow="column" width="fill" className="c7-align gap-4">
      <GiftList
        title={t("gifts.toYou")}
        gifts={records.openGiftsTo(memberId)}
        renderGift={(gift) => (
          <Item width="fill" description={gift.note} trailing={<GiftAnswerButtons gift={gift} />}>
            {text.incoming(gift)}
          </Item>
        )}
      />
      <GiftList
        title={t("gifts.fromYou")}
        gifts={records.openGiftsFrom(memberId)}
        renderGift={(gift) => (
          <Item width="fill" description={gift.note}>
            {text.outgoing(gift)}
          </Item>
        )}
      />
    </Box>
  );
}
