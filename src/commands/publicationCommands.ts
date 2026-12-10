import { privateOwnership, publicOwnership, type OwnedItem } from "../derived/derived";
import type { OwnedItemTable } from "../rules/rules";
import { now, type WriterOf } from "./writers";

export type ItemRow = OwnedItem & Record<string, unknown>;
type ItemChanges = Record<string, unknown>;

interface ItemWriter {
  insert(newRow: ItemChanges): { id: string };
  update(id: string, patch: ItemChanges): void;
}

export interface PublicationTables {
  items: ItemWriter;
  publications: Pick<WriterOf<"publications">, "insert">;
}

export const moneyFieldByTable = {
  deeds: "bills",
  rewards: "cost",
  achievements: "bonusPerLevel",
} as const satisfies Record<OwnedItemTable, string>;

function contentOf({
  id: _id,
  ownerId: _ownerId,
  stage: _stage,
  replacesId: _replacesId,
  revision: _revision,
  ...content
}: ItemRow): ItemChanges {
  return content;
}

export function draftOf(publicItem: ItemRow, memberId: string): ItemChanges {
  return {
    ...contentOf(publicItem),
    ...privateOwnership(memberId),
    replacesId: publicItem.id,
  };
}

export function saveDraft(
  items: ItemWriter,
  item: ItemRow,
  changes: ItemChanges,
  memberId: string,
): void {
  if (item.stage === "public")
    items.insert({ ...draftOf(item, memberId), ...changes });
  else items.update(item.id, { ...changes, stage: "private" });
}

export function publish(items: ItemWriter, item: ItemRow): void {
  if (item.stage === "private")
    items.update(item.id, { stage: "published", revision: item.revision + 1 });
}

export function unpublish(items: ItemWriter, item: ItemRow): void {
  if (item.stage === "published") items.update(item.id, { stage: "private" });
}

function publicIdAfterApproval(
  items: ItemWriter,
  item: ItemRow,
  publicContent: ItemChanges,
): string {
  if (item.replacesId === undefined)
    return items.insert({ ...publicContent, ...publicOwnership }).id;
  items.update(item.replacesId, publicContent);
  return item.replacesId;
}

export function approvePublication(
  tables: PublicationTables,
  itemTable: OwnedItemTable,
  item: ItemRow,
  price: number,
  at = now(),
): void {
  const publicContent = {
    ...contentOf(item),
    [moneyFieldByTable[itemTable]]: price,
  };
  const publicId = publicIdAfterApproval(tables.items, item, publicContent);
  tables.publications.insert({
    itemTable,
    itemId: item.id,
    revision: item.revision,
    verdict: "approved",
    publicId,
    at,
  });
}

export function declinePublication(
  tables: PublicationTables,
  itemTable: OwnedItemTable,
  item: ItemRow,
  at = now(),
): void {
  tables.publications.insert({
    itemTable,
    itemId: item.id,
    revision: item.revision,
    verdict: "rejected",
    at,
  });
}
