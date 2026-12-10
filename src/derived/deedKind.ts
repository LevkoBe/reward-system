import type { Deed } from "../data/data";
import type { DeedKind } from "../rules/rules";

export function kindOf(deed: Pick<Deed, "repeat" | "dueOn">): DeedKind {
  if (isRepeatable(deed)) return "repeatable";
  return deed.dueOn ? "planned" : "one-time";
}

export function isRepeatable(deed: Pick<Deed, "repeat">): boolean {
  return deed.repeat !== "never";
}

export function isRepeatingInPlan(deed: Pick<Deed, "repeat" | "list">): boolean {
  return isRepeatable(deed) && deed.list === "plan";
}
