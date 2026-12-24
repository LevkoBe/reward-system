import { useEffect, useState } from "react";
import { useNow } from "@levkobe/c7one-dev";
import { useRows } from "../data/data";
import { replayKingdomAsOf, type KingdomInputs, type KingdomMap } from "../derived/derived";
import { tickMs } from "../rules/rules";
import { useGroups } from "../session/session";

function hourIndexOf(timeMs: number): number {
  return Math.floor(timeMs / tickMs);
}

function lastSeenMapOf(inputs: KingdomInputs, seenAt: string | undefined, now: Date): KingdomMap | undefined {
  if (seenAt === undefined) return undefined;
  const seenMs = Date.parse(seenAt);
  const hasNewCampaigns = inputs.campaigns.some((campaign) => Date.parse(campaign.at) > seenMs);
  const isSameHour = hourIndexOf(seenMs) === hourIndexOf(now.getTime());
  if (seenMs >= now.getTime() || (isSameHour && !hasNewCampaigns)) return undefined;
  return replayKingdomAsOf(inputs, new Date(seenMs));
}

export function useLastSeenKingdomMap(): KingdomMap | undefined {
  const { currentGroup, rememberKingdomSeen } = useGroups();
  const campaigns = useRows("campaigns");
  const ledger = useRows("ledger");
  const now = useNow(tickMs);
  const [lastSeenMap] = useState(() => lastSeenMapOf({ campaigns, ledger }, currentGroup?.kingdomSeenAt, now));
  const groupId = currentGroup?.id;
  useEffect(() => {
    if (groupId) rememberKingdomSeen(groupId, now.toISOString());
  }, [groupId, now]);
  return lastSeenMap;
}
