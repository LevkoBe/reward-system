import { useEffect } from "react";
import { now } from "../commands/commands";
import { useRows } from "../data/data";
import { bonusesAfter, latestByAt } from "../derived/derived";
import { useGroups } from "../session/session";

export function useNewBonuses(memberId: string) {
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

  return { newBonuses, collect };
}
