import type { Deed, Member } from "../data/data";
import type { DeedPayer } from "../rules/rules";
import { isMentor, isPublic, privateOwnership, publicOwnership } from "./Publications";

export const bankStoreOwnership = { ...publicOwnership, origin: "written", payer: "bank" } as const;

export function writtenDeedOwnership(ownerId: string) {
  return { ...privateOwnership(ownerId), origin: "written", payer: "nobody" } as const;
}

export function deedOwnershipFor(member: Member) {
  return isMentor(member) ? bankStoreOwnership : writtenDeedOwnership(member.id);
}

export function worksheetOf(deeds: readonly Deed[], memberId: string): Deed[] {
  return deeds.filter((deed) => deed.ownerId === memberId);
}

export function deedSponsorIdOf(deed: Pick<Deed, "payer" | "sponsorId">): string | undefined {
  return deed.payer === "sponsor" ? deed.sponsorId : undefined;
}

export function isBankFunded(deed: Pick<Deed, "payer">): boolean {
  return deed.payer === "bank";
}

interface StoreFunding {
  payer: Extract<DeedPayer, "bank" | "sponsor">;
  sponsorId?: string;
}

export function storeFundingOf(storeDeed: Deed): StoreFunding {
  return isPublic(storeDeed) ? { payer: "bank" } : { payer: "sponsor", sponsorId: storeDeed.ownerId };
}

const agreedDeedFields = ["name", "examples", "coin"] as const;

export function hasAgreedTermsChanged(before: Deed, after: Deed): boolean {
  return agreedDeedFields.some((fieldName) => JSON.stringify(before[fieldName]) !== JSON.stringify(after[fieldName]));
}
