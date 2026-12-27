import { contactKinds, defaultStrategy, goalKinds, headcountKinds, protectedPlacesAmong, reachedKinds, type Strategy } from "../../rules/rules";

function choiceOr<Choice>(choices: readonly Choice[], value: unknown, fallback: Choice): Choice {
  return choices.includes(value as Choice) ? (value as Choice) : fallback;
}

export function validStrategy(stored: Partial<Strategy> | undefined): Strategy {
  return {
    headcount: choiceOr(headcountKinds, stored?.headcount, defaultStrategy.headcount),
    goal: choiceOr(goalKinds, stored?.goal, defaultStrategy.goal),
    contact: choiceOr(contactKinds, stored?.contact, defaultStrategy.contact),
    protect: Array.isArray(stored?.protect) ? protectedPlacesAmong(stored.protect) : defaultStrategy.protect,
    onReached: choiceOr(reachedKinds, stored?.onReached, defaultStrategy.onReached),
  };
}
