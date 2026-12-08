import type { Deed } from "../data/data";
import type { EarnRecords } from "./EarnRecords";

export interface VisibleDeeds {
  open: Deed[];
  done: Deed[];
}

function isOffered(
  deed: Deed,
  memberId: string,
  records: EarnRecords,
): boolean {
  if (deed.archived) return false;
  if (deed.assigneeId !== undefined && deed.assigneeId !== memberId)
    return false;
  return (
    deed.prerequisiteId === undefined ||
    records.hasApproved(memberId, deed.prerequisiteId)
  );
}

function isDone(deed: Deed, memberId: string, records: EarnRecords): boolean {
  return deed.kind === "one-time" && records.hasApproved(memberId, deed.id);
}

export function visibleDeeds(
  deeds: readonly Deed[],
  memberId: string,
  records: EarnRecords,
): VisibleDeeds {
  const offered = deeds.filter((deed) => isOffered(deed, memberId, records));
  return {
    open: offered.filter((deed) => !isDone(deed, memberId, records)),
    done: offered.filter((deed) => isDone(deed, memberId, records)),
  };
}
