import type { Deed } from "../data/data";
import {
  bankStoreOwnership,
  deedCoinOf,
  deedPriceOf,
  hasAgreedTermsChanged,
  isOffered,
  isPublic,
  privateOwnership,
  storeContentOf,
  publicOwnership,
  type OwnedItem,
} from "../derived/derived";
import {
  newDeedDefaults,
  stageByRequestedPayer,
  type CoinKind,
  type DeedCoin,
  type DeedOrigin,
  type OwnedItemTable,
  type Price,
  type RequestedPayer,
  type Stage,
} from "../rules/rules";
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

export interface RewardTerms {
  price: Price;
  priceCap?: number;
}

export interface ApprovalTermsByTable {
  deeds: Price;
  rewards: RewardTerms;
  achievements: number;
}

interface TableTerms<Terms> {
  termsOf(item: ItemRow): Terms;
  fieldsOf(terms: Terms): ItemChanges;
  recordedPriceOf(terms: Terms): Price | undefined;
}

const termsByTable: { [Table in OwnedItemTable]: TableTerms<ApprovalTermsByTable[Table]> } = {
  deeds: {
    termsOf: (deed) => deedPriceOf({ coin: (deed.coin as DeedCoin | undefined) ?? "bronze" }),
    fieldsOf: (price) => ({ coin: deedCoinOf(price) }),
    recordedPriceOf: (price) => price,
  },
  rewards: {
    termsOf: (reward) => ({
      price: { count: Number(reward.cost ?? 0), coin: (reward.coin as CoinKind | undefined) ?? "bronze" },
      priceCap: reward.priceCap as number | undefined,
    }),
    fieldsOf: ({ price, priceCap }) => ({ cost: price.count, coin: price.coin, priceCap }),
    recordedPriceOf: ({ price }) => price,
  },
  achievements: {
    termsOf: (achievement) => Number(achievement.bonusRate ?? 0),
    fieldsOf: (bonusRate) => ({ bonusRate }),
    recordedPriceOf: () => undefined,
  },
};

export function approvalTermsOf<Table extends OwnedItemTable>(itemTable: Table, item: ItemRow): ApprovalTermsByTable[Table] {
  return termsByTable[itemTable].termsOf(item);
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
  requestedPayer: _requestedPayer,
  authorId: _authorId,
  starred: _starred,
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
  deeds: (deed) => stageByRequestedPayer[deed.requestedPayer as RequestedPayer],
  rewards: (reward) => (reward.replacesId === undefined ? "sponsored" : "published"),
  achievements: () => "published",
};

export function publish(items: ItemWriter, itemTable: OwnedItemTable, item: ItemRow): void {
  if (item.stage === "private")
    items.update(item.id, { stage: publishedStageByTable[itemTable](item), revision: item.revision + 1 });
}

const unfundedDeed = { payer: "nobody", sponsorId: undefined } as const;

type DeedPaymentAfterSave = (savedDeed: Deed, hasTermsChanged: boolean) => ItemChanges | undefined;

function writtenDeedPaymentAfterSave(savedDeed: Deed, hasTermsChanged: boolean): ItemChanges | undefined {
  const stage = stageByRequestedPayer[savedDeed.requestedPayer];
  if (!hasTermsChanged && stage === savedDeed.stage) return undefined;
  const revision = hasTermsChanged ? savedDeed.revision + 1 : savedDeed.revision;
  return stage === "private" ? { stage, revision, coin: "none" } : { stage, revision };
}

function storeCopyPaymentAfterSave(savedDeed: Deed, hasTermsChanged: boolean): ItemChanges | undefined {
  return hasTermsChanged ? { stage: "published", ...unfundedDeed, revision: savedDeed.revision + 1 } : undefined;
}

const paymentAfterSaveByOrigin: Record<DeedOrigin, DeedPaymentAfterSave> = {
  written: writtenDeedPaymentAfterSave,
  store: storeCopyPaymentAfterSave,
};

export function settleDeedPayment(deeds: ItemWriter, savedDeed: Deed, deedBefore: Deed | undefined): void {
  if (isPublic(savedDeed)) return;
  const hasTermsChanged = deedBefore !== undefined && hasAgreedTermsChanged(deedBefore, savedDeed);
  const payment = paymentAfterSaveByOrigin[savedDeed.origin](savedDeed, hasTermsChanged);
  if (payment) deeds.update(savedDeed.id, payment);
}

export type DeedTerms = Pick<Deed, "coin" | "requestedPayer">;

export function changeDeedTerms(deeds: ItemWriter, deed: Deed, changes: Partial<DeedTerms>): void {
  const changedDeed = { ...deed, ...changes };
  deeds.update(deed.id, { ...changes, ...paymentAfterSaveByOrigin[deed.origin](changedDeed, true) });
}

export function toggleDeedStar(deeds: ItemWriter, deed: Deed): void {
  deeds.update(deed.id, { starred: !deed.starred });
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
  previousPublicId: string | undefined,
): string | undefined {
  if (deed.origin !== "written") return undefined;
  const storeContent = { ...publicContent, dueOn: undefined, archived: false, ...newDeedDefaults };
  if (previousPublicId !== undefined) {
    items.update(previousPublicId, storeContent);
    return previousPublicId;
  }
  return items.insert({ ...storeContent, ...bankStoreOwnership, authorId: deed.ownerId }).id;
}

type PublicIdAfterApproval = (
  items: ItemWriter,
  item: ItemRow,
  publicContent: ItemChanges,
  previousPublicId: string | undefined,
) => string | undefined;

const publicIdAfterApprovalByTable: Record<OwnedItemTable, PublicIdAfterApproval> = {
  deeds: storeEntryIdAfterApproval,
  rewards: publicIdAfterApproval,
  achievements: publicIdAfterApproval,
};

export function approvePublication<Table extends OwnedItemTable>(
  tables: PublicationTables,
  itemTable: Table,
  item: ItemRow,
  terms: ApprovalTermsByTable[Table],
  at = now(),
  previousPublicId?: string,
): void {
  const tableTerms = termsByTable[itemTable];
  const publicContent = { ...contentOf(item), ...tableTerms.fieldsOf(terms) };
  const publicId = publicIdAfterApprovalByTable[itemTable](tables.items, item, publicContent, previousPublicId);
  tables.publications.insert({
    itemTable,
    itemId: item.id,
    revision: item.revision,
    verdict: "approved",
    publicId,
    price: tableTerms.recordedPriceOf(terms),
    at,
  });
}

export function syncStoreEntryToSource(tables: PublicationTables, storeEntry: Deed, sourceDeed: Deed, at = now()): void {
  const sourceContent = storeContentOf(storeEntry);
  tables.items.update(sourceDeed.id, sourceContent);
  const syncedSource = { ...sourceDeed, ...sourceContent };
  approvePublication(tables, "deeds", syncedSource, deedPriceOf(storeEntry), at, storeEntry.id);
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
