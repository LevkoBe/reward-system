import { useEffect, useState } from "react";
import { useNow } from "@levkobe/c7one-dev";
import { playKingdomAsOf, type KingdomInputs, type KingdomMap } from "../derived/derived";
import { tickMs } from "../rules/rules";
import { useGroups } from "../session/session";
import { useKingdomInputs } from "./useKingdomMap";

function hourIndexOf(timeMs: number): number {
  return Math.floor(timeMs / tickMs);
}

function lastSeenMapOf(inputs: KingdomInputs | undefined, seenAt: string | undefined, now: Date): KingdomMap | undefined {
  if (!inputs || seenAt === undefined) return undefined;
  const seenMs = Date.parse(seenAt);
  const hasNewOrders = inputs.orders.some((order) => Date.parse(order.at) > seenMs);
  const isSameHour = hourIndexOf(seenMs) === hourIndexOf(now.getTime());
  if (seenMs >= now.getTime() || (isSameHour && !hasNewOrders)) return undefined;
  return playKingdomAsOf(inputs, new Date(seenMs));
}

export function useLastSeenKingdomMap(): KingdomMap | undefined {
  const { currentGroup, rememberKingdomSeen } = useGroups();
  const inputs = useKingdomInputs();
  const now = useNow(tickMs);
  const [lastSeenMap] = useState(() => lastSeenMapOf(inputs, currentGroup?.kingdomSeenAt, now));
  const groupId = currentGroup?.id;
  useEffect(() => {
    if (groupId) rememberKingdomSeen(groupId, now.toISOString());
  }, [groupId, now]);
  return lastSeenMap;
}
