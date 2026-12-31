import {
  contactKinds,
  defaultPriorities,
  defaultStrategy,
  dutyKinds,
  goalKinds,
  headcountKinds,
  protectedPlacesAmong,
  reachedKinds,
  type Priorities,
  type Strategy,
} from "../../rules/rules";

function choiceOr<Choice>(choices: readonly Choice[], value: unknown, fallback: Choice): Choice {
  return choices.includes(value as Choice) ? (value as Choice) : fallback;
}

export function validStrategy(stored: Partial<Strategy> | undefined): Strategy {
  return {
    headcount: choiceOr(headcountKinds, stored?.headcount, defaultStrategy.headcount),
    goal: choiceOr(goalKinds, stored?.goal, defaultStrategy.goal),
    contact: choiceOr(contactKinds, stored?.contact, defaultStrategy.contact),
    onReached: choiceOr(reachedKinds, stored?.onReached, defaultStrategy.onReached),
  };
}

function ranksEveryDuty(duties: unknown): duties is Priorities["duties"] {
  return Array.isArray(duties) && duties.length === dutyKinds.length && dutyKinds.every((duty) => duties.includes(duty));
}

export function validPriorities(stored: Partial<Priorities> | undefined): Priorities {
  return {
    duties: ranksEveryDuty(stored?.duties) ? stored.duties : defaultPriorities.duties,
    protect: Array.isArray(stored?.protect) ? protectedPlacesAmong(stored.protect) : defaultPriorities.protect,
    higherCoinFirst: choiceOr([true, false], stored?.higherCoinFirst, defaultPriorities.higherCoinFirst),
  };
}
