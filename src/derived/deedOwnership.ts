import type { Deed, Member } from "../data/data";
import type { DeedPayer } from "../rules/rules";
import { isMentor, isPublic, privateOwnership, publicOwnership, unreviewedPaymentKindOf, type DeedPayment } from "./Publications";
import { groupedBy } from "./rowMath";

export const bankStoreOwnership = { ...publicOwnership, origin: "written", payer: "bank" } as const;

export function draftDeedFieldsFor(ownerId: string) {
  return { ...privateOwnership(ownerId), origin: "written", payer: "nobody", requestedPayer: "nobody", coin: "none" } as const;
}

export function isDraftDeed(deed: Pick<Deed, "origin" | "stage">): boolean {
  return deed.origin === "written" && deed.stage === "private";
}

export function deedOwnershipFor(member: Member) {
  return isMentor(member) ? bankStoreOwnership : draftDeedFieldsFor(member.id);
}

export function storeContentOf({ name, examples, steps, tags, categoryId, coin, repeat, estimate }: Deed) {
  return { name, examples, steps, tags, categoryId, coin, repeat, estimate };
}

export function worksheetOf(deeds: readonly Deed[], memberId: string): Deed[] {
  return deeds.filter((deed) => deed.ownerId === memberId && !deed.archived);
}

export function deedSponsorIdOf(deed: Pick<Deed, "payer" | "sponsorId">): string | undefined {
  return deed.payer === "sponsor" ? deed.sponsorId : undefined;
}

export function isBankFunded(deed: Pick<Deed, "payer">): boolean {
  return deed.payer === "bank";
}

export function isCountedWithoutReview(fundedDeed: Pick<Deed, "payer" | "stage">): boolean {
  return unreviewedPaymentKindOf(fundedDeed) !== undefined;
}

interface StoreFunding {
  payer: Extract<DeedPayer, "bank" | "sponsor">;
  sponsorId?: string;
}

export function storeFundingOf(storeDeed: Deed): StoreFunding {
  return isPublic(storeDeed) ? { payer: "bank" } : { payer: "sponsor", sponsorId: storeDeed.ownerId };
}

export function storePaymentOf(storeDeed: Deed): DeedPayment {
  const { payer, sponsorId } = storeFundingOf(storeDeed);
  return { kind: payer, sponsorId };
}

const agreedDeedFields = ["name", "examples", "coin", "requestedPayer"] as const;

export function hasAgreedTermsChanged(before: Deed, after: Deed): boolean {
  return agreedDeedFields.some((fieldName) => JSON.stringify(before[fieldName]) !== JSON.stringify(after[fieldName]));
}

function authorIdOf(storeDeed: Pick<Deed, "ownerId" | "stage" | "authorId">): string | undefined {
  return isPublic(storeDeed) ? storeDeed.authorId : storeDeed.ownerId;
}

export function isStoreCopy(deed: Pick<Deed, "origin">): boolean {
  return deed.origin === "store";
}

export function storeCopiesByOwnerId(deeds: readonly Deed[]): Map<string, Deed[]> {
  return groupedBy(deeds.filter((deed) => isStoreCopy(deed) && !deed.archived), (deed) => deed.ownerId);
}

interface StoreSections {
  commonDeeds: Deed[];
  deedsByAuthorId: Map<string, Deed[]>;
}

export function storeSectionsOf(storeDeeds: readonly Deed[], memberIds: ReadonlySet<string>): StoreSections {
  const sectionAuthorIdOf = (deed: Deed) => {
    const authorId = authorIdOf(deed);
    return authorId !== undefined && memberIds.has(authorId) ? authorId : undefined;
  };
  return {
    commonDeeds: storeDeeds.filter((deed) => sectionAuthorIdOf(deed) === undefined),
    deedsByAuthorId: groupedBy(storeDeeds, sectionAuthorIdOf),
  };
}
