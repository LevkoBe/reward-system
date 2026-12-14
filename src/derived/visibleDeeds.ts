import type { Deed } from "../data/data";
import type { EarnRecords } from "./EarnRecords";
import { standingOf } from "./deedStanding";

export interface VisibleDeeds {
  open: Deed[];
  done: Deed[];
}

export function visibleDeeds(
  deeds: readonly Deed[],
  memberId: string,
  records: EarnRecords,
  now: Date = new Date(),
): VisibleDeeds {
  const context = { memberId, records, now };
  const finishedDeeds = new Set(deeds.filter((deed) => standingOf(deed, context) === "finished"));
  return {
    open: deeds.filter((deed) => !finishedDeeds.has(deed)),
    done: [...finishedDeeds],
  };
}
