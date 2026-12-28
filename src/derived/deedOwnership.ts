import type { Deed, Member } from "../data/data";
import { isMentor, isPaidByItsOwner, isPublic, privateOwnership, publicOwnership, unreviewedPaymentKindOf } from "./Publications";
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

export function storeContentOf({ name, examples, steps, tags, categoryId, coin, repeat, schedule, estimate }: Deed) {
  return { name, examples, steps, tags, categoryId, coin, repeat, schedule, estimate };
}

export function storeDeedsOf(deeds: readonly Deed[]): Deed[] {
  return deeds.filter((deed) => !deed.archived);
}

export function commonDeedsOf(deeds: readonly Deed[]): Deed[] {
  return storeDeedsOf(deeds).filter(isPublic);
}

export function worksheetOf(deeds: readonly Deed[], memberId: string): Deed[] {
  return deedsEverOwnedBy(memberId, deeds).filter((deed) => !deed.archived);
}

export function deedsEverOwnedBy(memberId: string, deeds: readonly Deed[]): Deed[] {
  return deeds.filter((deed) => deed.ownerId === memberId);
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

export function bankPaidDeedFieldsFor(ownerId: string) {
  return { ...privateOwnership(ownerId), origin: "store", payer: "bank" } as const;
}

function payingMemberIdOf(fundedDeed: Deed): string | undefined {
  return isPaidByItsOwner(fundedDeed) ? fundedDeed.ownerId : deedSponsorIdOf(fundedDeed);
}

export function copyOwnershipOf(fundedDeed: Deed, copyOwnerId: string) {
  if (isBankFunded(fundedDeed)) return bankPaidDeedFieldsFor(copyOwnerId);
  const sponsorId = payingMemberIdOf(fundedDeed);
  if (sponsorId === undefined || sponsorId === copyOwnerId) return draftDeedFieldsFor(copyOwnerId);
  return { ...privateOwnership(copyOwnerId), origin: "store", payer: "sponsor", sponsorId } as const;
}

const agreedDeedFields = ["name", "examples", "coin", "requestedPayer"] as const;

export function hasAgreedTermsChanged(before: Deed, after: Deed): boolean {
  return agreedDeedFields.some((fieldName) => JSON.stringify(before[fieldName]) !== JSON.stringify(after[fieldName]));
}

interface StoreSections {
  commonDeeds: Deed[];
  deedsByOwnerId: Map<string, Deed[]>;
}

export function storeSectionsOf(storeDeeds: readonly Deed[], memberIds: ReadonlySet<string>): StoreSections {
  const isOwnedByMember = ({ ownerId }: Deed) => ownerId !== undefined && memberIds.has(ownerId);
  return {
    commonDeeds: storeDeeds.filter((deed) => !isOwnedByMember(deed)),
    deedsByOwnerId: groupedBy(storeDeeds.filter(isOwnedByMember), (deed) => deed.ownerId!),
  };
}
