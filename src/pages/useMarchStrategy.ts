import { useState } from "react";
import type { KingdomMap, PlanAudience } from "../derived/derived";
import { defaultStrategy, type Strategy } from "../rules/rules";

export function useMarchStrategy(map: KingdomMap, memberId: string) {
  const plannedStrategyOf = (audience: PlanAudience) => map.planByAudienceOf(memberId).get(audience)?.strategy ?? defaultStrategy;
  const [audience, setAudience] = useState<PlanAudience>("all");
  const [strategy, setStrategy] = useState<Strategy>(() => plannedStrategyOf("all"));
  const selectAudience = (nextAudience: PlanAudience) => {
    setAudience(nextAudience);
    setStrategy(plannedStrategyOf(nextAudience));
  };
  const changeStrategy = (change: Partial<Strategy>) => setStrategy((current) => ({ ...current, ...change }));
  return { audience, strategy, selectAudience, changeStrategy };
}
