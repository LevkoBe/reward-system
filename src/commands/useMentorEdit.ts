import { useTable, type Deed, type Reward } from "../data/data";
import { isPublic } from "../derived/derived";
import type { OwnedItemTable } from "../rules/rules";
import { approveCoinSetByMentor } from "./publicationCommands";
import { now } from "./writers";

export function useMentorEdit() {
  const deeds = useTable("deeds");
  const publications = useTable("publications");
  const itemEdits = useTable("itemEdits");
  return (itemTable: OwnedItemTable, savedItem: Deed | Reward, itemBefore: Deed | Reward) => {
    if (isPublic(savedItem) || savedItem.ownerId === undefined) return;
    const at = now();
    const isDeedRepriced = itemTable === "deeds" && savedItem.coin !== itemBefore.coin;
    if (isDeedRepriced) approveCoinSetByMentor({ items: deeds, publications }, savedItem as Deed, at);
    itemEdits.insert({ itemTable, itemId: savedItem.id, ownerId: savedItem.ownerId, name: savedItem.name, at });
  };
}
