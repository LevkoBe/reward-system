import { useState } from "react";
import type { KingdomMap } from "../derived/derived";
import { defaultStrategy, isSamePriorities, isSameStrategy, type CoinKind, type Priorities, type Strategy, type Troop } from "../rules/rules";

export function useMarchStrategy(map: KingdomMap, memberId: string) {
  const [chosenCoin, setChosenCoin] = useState<CoinKind>();
  const [editedStrategy, setEditedStrategy] = useState<Strategy>();
  const [editedPriorities, setEditedPriorities] = useState<Priorities>();
  const troop: Troop = chosenCoin ?? "all";
  const plan = map.planByTroopOf(memberId).get(troop);
  const plannedStrategy = plan?.strategy ?? defaultStrategy;
  const strategy = editedStrategy ?? plannedStrategy;
  const plannedPriorities = map.prioritiesOf(memberId);
  const priorities = editedPriorities ?? plannedPriorities;
  const toggleCoin = (coin: CoinKind) => {
    setChosenCoin(coin === chosenCoin ? undefined : coin);
    setEditedStrategy(undefined);
  };
  const changeStrategy = (change: Partial<Strategy>) => setEditedStrategy({ ...strategy, ...change });
  const isChanged = !isSameStrategy(strategy, plannedStrategy) || !isSamePriorities(priorities, plannedPriorities);
  return { chosenCoin, troop, plan, strategy, priorities, isChanged, toggleCoin, changeStrategy, changePriorities: setEditedPriorities };
}
