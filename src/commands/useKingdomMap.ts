import { useMemo } from "react";
import { useNow } from "@levkobe/c7one-dev";
import { useRows } from "../data/data";
import { currentGameOf, hasKingdomPast, pastKingdomMapsOf, playKingdom, type KingdomInputs, type KingdomMap } from "../derived/derived";
import { tickMs } from "../rules/rules";

export function useKingdomInputs(): KingdomInputs | undefined {
  const games = useRows("kingdomGames");
  const checkpoints = useRows("kingdomCheckpoints");
  const orders = useRows("kingdomOrders");
  const ledger = useRows("ledger");
  return useMemo(() => {
    const game = currentGameOf(games);
    return game && { game, checkpoints, orders, ledger };
  }, [games, checkpoints, orders, ledger]);
}

export function useKingdomMap(): KingdomMap | undefined {
  const inputs = useKingdomInputs();
  const hourTick = useNow(tickMs);
  return useMemo(() => inputs && playKingdom(inputs, new Date()), [inputs, hourTick]);
}

export function usePastKingdomMaps(): (() => readonly KingdomMap[]) | undefined {
  const inputs = useKingdomInputs();
  const hourTick = useNow(tickMs);
  return useMemo(() => {
    if (!inputs || !hasKingdomPast(inputs, new Date())) return undefined;
    return () => pastKingdomMapsOf(inputs, new Date());
  }, [inputs, hourTick]);
}
