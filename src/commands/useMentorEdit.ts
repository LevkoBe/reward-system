import { useTable, type Deed, type Reward } from "../data/data";
import { isPublic } from "../derived/derived";
import type { OwnedItemTable } from "../rules/rules";
import { syncStoreEntryToSource } from "./publicationCommands";
import { useSourceDeedOf } from "./useSourceDeedOf";
import { now } from "./writers";

export function useMentorEdit() {
  const sourceDeedOf = useSourceDeedOf();
  const deeds = useTable("deeds");
  const publicationWriter = useTable("publications");
  const itemEdits = useTable("itemEdits");
  return (itemTable: OwnedItemTable, savedItem: Deed | Reward) => {
    const at = now();
    const isStoreEntry = itemTable === "deeds" && isPublic(savedItem);
    const sourceDeed = isStoreEntry ? sourceDeedOf(savedItem as Deed) : undefined;
    if (sourceDeed) syncStoreEntryToSource({ items: deeds, publications: publicationWriter }, savedItem as Deed, sourceDeed, at);
    const playerId = isPublic(savedItem) ? sourceDeed?.ownerId : savedItem.ownerId;
    if (playerId) itemEdits.insert({ itemTable, itemId: savedItem.id, ownerId: playerId, name: savedItem.name, at });
  };
}
