import { bankStoreOwnership, deedCoinOf, deedPriceOf, isOffered, privateOwnership, publicOwnership, type OwnedItem } from "../derived/derived";
import { type CoinKind, type DeedCoin, type OwnedItemTable, type Price, type Stage } from "../rules/rules";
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

export const countFieldByTable = {
  deeds: undefined,
  rewards: "cost",
  achievements: "bonusPerLevel",
} as const satisfies Record<OwnedItemTable, string | undefined>;

export function itemPriceOf(itemTable: OwnedItemTable, item: ItemRow): Price {
  const countField = countFieldByTable[itemTable];
  if (countField === undefined) return deedPriceOf({ coin: (item.coin as DeedCoin | undefined) ?? "bronze" });
  return { count: Number(item[countField] ?? 0), coin: (item.coin as CoinKind | undefined) ?? "bronze" };
}

function priceFieldsOf(itemTable: OwnedItemTable, price: Price): ItemChanges {
  const countField = countFieldByTable[itemTable];
  return countField === undefined ? { coin: deedCoinOf(price) } : { [countField]: price.count, coin: price.coin };
}

export function contentOf({
  id: _id,
  ownerId: _ownerId,
  stage: _stage,
  replacesId: _replacesId,
  revision: _revision,
  origin: _origin,
  payer: _payer,
  sponsorId: _sponsorId,
  sponsoring: _sponsoring,
  authorId: _authorId,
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

const publishedStageByTable: Record<OwnedItemTable, (item: ItemRow) => Stage> = {
  deeds: (deed) => (deed.origin === "written" && deed.sponsoring === true && deed.coin !== "none" ? "sponsored" : "published"),
  rewards: (reward) => (reward.replacesId === undefined ? "sponsored" : "published"),
  achievements: () => "published",
};

export function publish(items: ItemWriter, itemTable: OwnedItemTable, item: ItemRow): void {
  if (item.stage === "private")
    items.update(item.id, { stage: publishedStageByTable[itemTable](item), revision: item.revision + 1 });
}

export function dropDeedFunding(items: ItemWriter, deed: ItemRow): void {
  items.update(deed.id, { stage: "private", payer: "nobody", sponsorId: undefined, revision: deed.revision + 1 });
}

export function unpublish(items: ItemWriter, item: ItemRow): void {
  if (isOffered(item)) items.update(item.id, { stage: "private" });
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

function storeEntryIdAfterApproval(
  items: ItemWriter,
  deed: ItemRow,
  publicContent: ItemChanges,
): string | undefined {
  if (deed.origin !== "written") return undefined;
  const storeEntry = {
    ...publicContent,
    list: "plan",
    dueOn: undefined,
    archived: false,
    sponsoring: false,
    ...bankStoreOwnership,
    authorId: deed.ownerId,
  };
  return items.insert(storeEntry).id;
}

type PublicIdAfterApproval = (items: ItemWriter, item: ItemRow, publicContent: ItemChanges) => string | undefined;

const publicIdAfterApprovalByTable: Record<OwnedItemTable, PublicIdAfterApproval> = {
  deeds: storeEntryIdAfterApproval,
  rewards: publicIdAfterApproval,
  achievements: publicIdAfterApproval,
};

export function approvePublication(
  tables: PublicationTables,
  itemTable: OwnedItemTable,
  item: ItemRow,
  price: Price,
  at = now(),
): void {
  const publicContent = { ...contentOf(item), ...priceFieldsOf(itemTable, price) };
  const publicId = publicIdAfterApprovalByTable[itemTable](tables.items, item, publicContent);
  tables.publications.insert({
    itemTable,
    itemId: item.id,
    revision: item.revision,
    verdict: "approved",
    publicId,
    price,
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
