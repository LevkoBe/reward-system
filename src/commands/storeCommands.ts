import type { Deed } from "../data/data";
import { deedPriceOf, isPublic, privateOwnership, storeContentOf, storeFundingOf } from "../derived/derived";
import { newDeedDefaults, stageByRequestedPayer } from "../rules/rules";
import { approvePublication, type PublicationTables } from "./publicationCommands";
import { now, type WriterOf } from "./writers";

export interface StoreCopyTables {
  deeds: Pick<WriterOf<"deeds">, "insert" | "update">;
  publications: Pick<WriterOf<"publications">, "insert">;
}

function ownCopyFields(memberId: string, storeDeed: Deed, order: number, at: string) {
  return { ...storeContentOf(storeDeed), ...newDeedDefaults, ...privateOwnership(memberId), order, archived: false, createdAt: at };
}

function addApprovedOwnDeed(tables: StoreCopyTables, memberId: string, storeDeed: Deed, order: number, at: string): Deed {
  const ownDeed = tables.deeds.insert({
    ...ownCopyFields(memberId, storeDeed, order, at),
    origin: "written",
    payer: "nobody",
    stage: stageByRequestedPayer.bank,
    revision: 1,
  });
  const publicationTables: PublicationTables = { items: tables.deeds, publications: tables.publications };
  approvePublication(publicationTables, "deeds", ownDeed, deedPriceOf(storeDeed), at);
  return ownDeed;
}

function addSponsoredCopy(tables: StoreCopyTables, memberId: string, storeDeed: Deed, order: number, at: string): Deed {
  return tables.deeds.insert({ ...ownCopyFields(memberId, storeDeed, order, at), origin: "store", ...storeFundingOf(storeDeed) });
}

export function addFromStore(tables: StoreCopyTables, memberId: string, storeDeed: Deed, order: number, at = now()): Deed {
  const addCopy = isPublic(storeDeed) ? addApprovedOwnDeed : addSponsoredCopy;
  return addCopy(tables, memberId, storeDeed, order, at);
}
