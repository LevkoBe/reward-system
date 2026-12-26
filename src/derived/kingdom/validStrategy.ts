import { contactKinds, defaultStrategy, goalKinds, headcountKinds, reachedKinds, type Strategy } from "../../rules/rules";

function choiceOr<Choice>(choices: readonly Choice[], value: unknown, fallback: Choice): Choice {
  return choices.includes(value as Choice) ? (value as Choice) : fallback;
}

function wholeCountOr(value: unknown, fallback: number): number {
  return typeof value === "number" && Number.isInteger(value) && value >= 0 ? value : fallback;
}

export function validStrategy(stored: Partial<Strategy> | undefined): Strategy {
  return {
    headcount: choiceOr(headcountKinds, stored?.headcount, defaultStrategy.headcount),
    goal: choiceOr(goalKinds, stored?.goal, defaultStrategy.goal),
    contact: choiceOr(contactKinds, stored?.contact, defaultStrategy.contact),
    garrison: wholeCountOr(stored?.garrison, defaultStrategy.garrison),
    onReached: choiceOr(reachedKinds, stored?.onReached, defaultStrategy.onReached),
  };
}
