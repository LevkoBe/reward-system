import { useState } from "react";
import type { KingdomMap } from "../derived/derived";
import { defaultStrategy, isSameStrategy, type CoinKind, type Strategy } from "../rules/rules";

export function useMarchStrategy(map: KingdomMap, memberId: string) {
  const [coin, setCoin] = useState<CoinKind>();
  const [strategy, setStrategy] = useState<Strategy>(defaultStrategy);
  const planByCoin = map.planByCoinOf(memberId);
  const plannedStrategyOf = (plannedCoin: CoinKind) => planByCoin.get(plannedCoin)?.strategy ?? defaultStrategy;
  const chooseCoin = (nextCoin: CoinKind | undefined) => {
    setCoin(nextCoin);
    setStrategy(nextCoin ? plannedStrategyOf(nextCoin) : defaultStrategy);
  };
  const changeStrategy = (change: Partial<Strategy>) => setStrategy((current) => ({ ...current, ...change }));
  const isChanged = coin !== undefined && !isSameStrategy(strategy, plannedStrategyOf(coin));
  return { coin, plan: coin && planByCoin.get(coin), strategy, isChanged, chooseCoin, changeStrategy };
}
