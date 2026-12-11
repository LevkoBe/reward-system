import type { Deed } from "../data/data";
import { backlogQuadrants, type BacklogQuadrant, type DeedKind, type DeedList } from "../rules/rules";

export function kindOf(deed: Pick<Deed, "repeat" | "dueOn">): DeedKind {
  if (isRepeatable(deed)) return "repeatable";
  return deed.dueOn ? "planned" : "one-time";
}

export function isRepeatable(deed: Pick<Deed, "repeat">): boolean {
  return deed.repeat !== "never";
}

export function isBacklogQuadrant(list: DeedList): list is BacklogQuadrant {
  return (backlogQuadrants as readonly DeedList[]).includes(list);
}

export function isInBacklog(deed: Pick<Deed, "list">): boolean {
  return isBacklogQuadrant(deed.list);
}

export function isRepeatingInPlan(deed: Pick<Deed, "repeat" | "list">): boolean {
  return isRepeatable(deed) && deed.list === "plan";
}
