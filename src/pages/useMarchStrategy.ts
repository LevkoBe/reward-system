import { useState } from "react";
import type { KingdomMap } from "../derived/derived";
import { defaultStrategy, isSameStrategy, type CoinKind, type Strategy, type Troop } from "../rules/rules";

export function useMarchStrategy(map: KingdomMap, memberId: string) {
  const [chosenCoin, setChosenCoin] = useState<CoinKind>();
  const [editedStrategy, setEditedStrategy] = useState<Strategy>();
  const troop: Troop = chosenCoin ?? "all";
  const plan = map.planByTroopOf(memberId).get(troop);
  const plannedStrategy = plan?.strategy ?? defaultStrategy;
  const strategy = editedStrategy ?? plannedStrategy;
  const toggleCoin = (coin: CoinKind) => {
    setChosenCoin(coin === chosenCoin ? undefined : coin);
    setEditedStrategy(undefined);
  };
  const changeStrategy = (change: Partial<Strategy>) => setEditedStrategy({ ...strategy, ...change });
  const isChanged = !isSameStrategy(strategy, plannedStrategy);
  return { chosenCoin, troop, plan, strategy, isChanged, toggleCoin, changeStrategy };
}
