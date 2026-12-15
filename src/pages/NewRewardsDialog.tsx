import { useEffect } from "react";
import { Award } from "lucide-react";
import { Box, Button, Item, Modal } from "@levkobe/c7one-dev";
import { now } from "../commands/commands";
import { useRows } from "../data/data";
import { bonusesAfter, latestByAt, priceOfEntry } from "../derived/derived";
import { useI18n } from "../i18n/i18n";
import { useGroups } from "../session/session";
import { CoinBadge } from "./CoinBadge";

export function NewRewardsDialog({ memberId }: { memberId: string }) {
  const { t } = useI18n();
  const { currentGroup, rememberRewardsSeen } = useGroups();
  const ledger = useRows("ledger");
  const seenAt = currentGroup?.rewardsSeenAtByMemberId?.[memberId];
  const newBonuses = seenAt === undefined ? [] : bonusesAfter(memberId, ledger, seenAt);

  useEffect(() => {
    if (currentGroup && seenAt === undefined) rememberRewardsSeen(currentGroup, memberId, now());
  }, [currentGroup, memberId, seenAt]);

  const collect = () => {
    const latest = latestByAt(newBonuses);
    if (currentGroup && latest) rememberRewardsSeen(currentGroup, memberId, latest.at);
  };

  return (
    <Modal
      open={newBonuses.length > 0}
      onOpenChange={(open) => !open && collect()}
      title={t("rewards.title")}
      description={t("rewards.description")}
      footer={
        <Box flow="row" width="fill" className="justify-end">
          <Button onClick={collect}>{t("rewards.collect")}</Button>
        </Box>
      }
    >
      <Box flow="column" width="fill">
        {newBonuses.map((bonus) => (
          <Item
            key={bonus.id}
            icon={Award}
            description={bonus.level === undefined ? undefined : t("rewards.level", { level: bonus.level })}
            trailing={<CoinBadge price={priceOfEntry(bonus)} />}
          >
            {bonus.note}
          </Item>
        ))}
      </Box>
    </Modal>
  );
}
