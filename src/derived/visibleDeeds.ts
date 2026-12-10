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
  hiddenIds: ReadonlySet<string> = new Set(),
  now: Date = new Date(),
): VisibleDeeds {
  const context = { memberId, records, hiddenIds, now };
  const shown = deeds
    .filter((deed) => !deed.archived)
    .map((deed) => ({ deed, standing: standingOf(deed, context) }))
    .filter(({ standing }) => standing !== "hidden");
  return {
    open: shown.filter(({ standing }) => standing !== "finished").map(({ deed }) => deed),
    done: shown.filter(({ standing }) => standing === "finished").map(({ deed }) => deed),
  };
}
