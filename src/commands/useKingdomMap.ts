import { useMemo } from "react";
import { useRows } from "../data/data";
import { replayKingdom, type KingdomMap } from "../derived/derived";
import { tickMs } from "../rules/rules";
import { useKingdomNow } from "./kingdomClock";

export function useKingdomMap(): KingdomMap {
  const campaigns = useRows("campaigns");
  const ledger = useRows("ledger");
  const now = useKingdomNow(tickMs);
  return useMemo(() => replayKingdom({ campaigns, ledger }, now), [campaigns, ledger, now]);
}
