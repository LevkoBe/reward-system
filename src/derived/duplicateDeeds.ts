import type { Deed, Publication } from "../data/data";
import { commonDeedsOf } from "./deedOwnership";
import { groupedBy, rowById } from "./rowMath";

export interface CommonDeed {
  deed: Deed;
  approvedOwnerId?: string;
}

export interface DuplicateGroup {
  name: string;
  commonDeeds: CommonDeed[];
}

function comparableNameOf({ name }: Pick<Deed, "name">): string {
  return name.trim().replace(/\s+/g, " ").toLocaleLowerCase();
}

function approvedOwnerIdByCopyId(deeds: readonly Deed[], publications: readonly Publication[]): Map<string, string> {
  const deedById = rowById(deeds);
  return new Map(
    publications.flatMap(({ itemTable, itemId, publicId }) => {
      const approvedDeed = itemTable === "deeds" ? deedById.get(itemId) : undefined;
      const isListed = approvedDeed?.ownerId !== undefined && !approvedDeed.archived;
      return isListed && publicId !== undefined ? [[publicId, approvedDeed.ownerId!] as const] : [];
    }),
  );
}

export function duplicateGroupsOf(deeds: readonly Deed[], publications: readonly Publication[]): DuplicateGroup[] {
  const ownerIdByCopyId = approvedOwnerIdByCopyId(deeds, publications);
  const commonDeeds = commonDeedsOf(deeds).map((deed): CommonDeed => ({ deed, approvedOwnerId: ownerIdByCopyId.get(deed.id) }));
  const groups = [...groupedBy(commonDeeds, ({ deed }) => comparableNameOf(deed)).values()];
  return groups
    .filter((group) => group.length > 1 || group[0].approvedOwnerId !== undefined)
    .map((group) => ({ name: group[0].deed.name, commonDeeds: group }));
}

export function suggestedRemovalIdsOf(groups: readonly DuplicateGroup[]): string[] {
  return groups.flatMap(({ commonDeeds }) => {
    const firstOriginal = commonDeeds.find(({ approvedOwnerId }) => approvedOwnerId === undefined);
    return commonDeeds.filter((commonDeed) => commonDeed !== firstOriginal).map(({ deed }) => deed.id);
  });
}
