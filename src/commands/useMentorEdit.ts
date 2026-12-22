import { useMemo } from "react";
import { useRows, useTable, type Deed, type Reward } from "../data/data";
import { isPublic, rowById } from "../derived/derived";
import type { OwnedItemTable } from "../rules/rules";
import { syncStoreEntryToSource } from "./publicationCommands";
import { usePublications } from "./usePublications";
import { now } from "./writers";

export function useMentorEdit() {
  const publications = usePublications();
  const deedRows = useRows("deeds");
  const deedById = useMemo(() => rowById(deedRows), [deedRows]);
  const deeds = useTable("deeds");
  const publicationWriter = useTable("publications");
  const itemEdits = useTable("itemEdits");
  return (itemTable: OwnedItemTable, savedItem: Deed | Reward) => {
    const at = now();
    const isStoreEntry = itemTable === "deeds" && isPublic(savedItem);
    const sourceId = isStoreEntry ? publications.sourceIdOf(savedItem) : undefined;
    const sourceDeed = sourceId === undefined ? undefined : deedById.get(sourceId);
    if (sourceDeed) syncStoreEntryToSource({ items: deeds, publications: publicationWriter }, savedItem as Deed, sourceDeed, at);
    const playerId = isPublic(savedItem) ? sourceDeed?.ownerId : savedItem.ownerId;
    if (playerId) itemEdits.insert({ itemTable, itemId: savedItem.id, ownerId: playerId, name: savedItem.name, at });
  };
}
