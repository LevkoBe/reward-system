import { useMemo } from "react";
import { useNow } from "@levkobe/c7one-dev";
import { useRows } from "../data/data";
import { replayKingdom, type KingdomMap } from "../derived/derived";
import { tickMs } from "../rules/rules";

export function useKingdomMap(): KingdomMap {
  const campaigns = useRows("campaigns");
  const ledger = useRows("ledger");
  const now = useNow(tickMs);
  return useMemo(() => replayKingdom({ campaigns, ledger }, now), [campaigns, ledger, now]);
}
