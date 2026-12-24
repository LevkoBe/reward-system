import { useEffect } from "react";
import { useNow } from "@levkobe/c7one-dev";
import { useDataStatus, useRows, useTable } from "../data/data";
import { tickMs } from "../rules/rules";
import { keepKingdom, type KingdomUpkeepTables } from "./kingdomUpkeep";

export function useKingdomUpkeep(isKeeping: boolean): void {
  const status = useDataStatus();
  const now = useNow(tickMs);
  const games = useRows("kingdomGames");
  const checkpoints = useRows("kingdomCheckpoints");
  const orders = useRows("kingdomOrders");
  const ledger = useRows("ledger");
  const trophies = useRows("trophies");
  const campaigns = useRows("campaigns");
  const tables: KingdomUpkeepTables = {
    kingdomGames: useTable("kingdomGames"),
    kingdomCheckpoints: useTable("kingdomCheckpoints"),
    kingdomOrders: useTable("kingdomOrders"),
    trophies: useTable("trophies"),
  };

  useEffect(() => {
    if (!isKeeping || status !== "ready") return;
    keepKingdom(tables, { games, checkpoints, orders, ledger, trophies, campaigns }, now);
  }, [isKeeping, status, now, games, checkpoints, orders, ledger, trophies, campaigns]);
}
