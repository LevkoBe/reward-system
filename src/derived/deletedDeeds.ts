import type { Deed } from "../data/data";
import type { EarnRecords } from "./EarnRecords";
import { groupedBy } from "./rowMath";

export interface DeletedDeed {
  deed: Deed;
  ownerId: string;
  completions: number;
}

function mostCompletedFirst(left: DeletedDeed, right: DeletedDeed): number {
  return right.completions - left.completions;
}

export function deletedDeedsByOwnerId(
  deeds: readonly Deed[],
  memberIds: Iterable<string>,
  records: Pick<EarnRecords, "netClaimed">,
): Map<string, DeletedDeed[]> {
  const knownIds = new Set(memberIds);
  const deletedDeeds = deeds.flatMap((deed): DeletedDeed[] => {
    const { id, ownerId, archived } = deed;
    if (!archived || ownerId === undefined || !knownIds.has(ownerId)) return [];
    return [{ deed, ownerId, completions: records.netClaimed(ownerId, id) }];
  });
  return groupedBy(deletedDeeds.sort(mostCompletedFirst), ({ ownerId }) => ownerId);
}
