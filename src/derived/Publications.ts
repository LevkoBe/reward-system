import type { Claim, Member, Publication } from "../data/data";
import { isAdoptableByBankByTable, type OwnedItemTable, type Stage } from "../rules/rules";
import { groupedBy, latestByAt } from "./rowMath";

export interface OwnedItem {
  id: string;
  ownerId?: string;
  stage: Stage;
  replacesId?: string;
  revision: number;
}

export type ItemStatus = "public" | "sponsored" | "draft" | "awaiting" | "declined";

export function isPublic(item: { stage: Stage }): boolean {
  return item.stage === "public";
}

export function isSponsored(item: { stage: Stage }): boolean {
  return item.stage === "sponsored";
}

export function sponsorIdOf(item: OwnedItem): string | undefined {
  return isPublic(item) ? undefined : item.ownerId;
}

export function isEditableBy(item: OwnedItem, memberId: string): boolean {
  return isPublic(item) || item.ownerId === memberId;
}

export const publicOwnership = { stage: "public", revision: 0 } as const;

export function privateOwnership(ownerId: string) {
  return { ownerId, stage: "private" as const, revision: 0 };
}

export function isMentor(member: Member): boolean {
  return member.role === "admin";
}

export function ownershipFor(member: Member) {
  return isMentor(member) ? publicOwnership : privateOwnership(member.id);
}

export function targetIdOf(item: OwnedItem): string {
  return item.replacesId ?? item.id;
}

export class Publications {
  private readonly approvalByItemId: Map<string, Publication>;
  private readonly decisionsByItemId: Map<string, Publication[]>;

  constructor(publications: readonly Publication[]) {
    this.approvalByItemId = new Map(
      publications
        .filter((publication) => publication.verdict === "approved")
        .map((publication) => [publication.itemId, publication]),
    );
    this.decisionsByItemId = groupedBy(publications, (publication) => publication.itemId);
  }

  isApproved(item: OwnedItem): boolean {
    return this.approvalByItemId.has(item.id);
  }

  publicIdOf(itemId: string): string | undefined {
    return this.approvalByItemId.get(itemId)?.publicId;
  }

  statusOf(item: OwnedItem): ItemStatus {
    if (isPublic(item)) return "public";
    if (isSponsored(item)) return "sponsored";
    if (item.stage === "private") return "draft";
    return this.latestDecision(item)?.verdict === "rejected" ? "declined" : "awaiting";
  }

  isAwaitingDecision(item: OwnedItem, table: OwnedItemTable): boolean {
    const isOffered = item.stage === "published" || (isSponsored(item) && isAdoptableByBankByTable[table]);
    return isOffered && !this.isApproved(item) && this.latestDecision(item) === undefined;
  }

  inViewOf<Item extends OwnedItem>(items: readonly Item[], memberId: string): Item[] {
    const unadopted = items.filter((item) => !isPublic(item) && !this.isApproved(item));
    const mine = unadopted.filter((item) => item.ownerId === memberId);
    const sponsoredByOthers = unadopted.filter((item) => isSponsored(item) && item.ownerId !== memberId);
    const replacedIds = new Set(mine.map((item) => item.replacesId));
    const publicItems = items.filter((item) => isPublic(item) && !replacedIds.has(item.id));
    return [...publicItems, ...sponsoredByOthers, ...mine];
  }

  private latestDecision(item: OwnedItem): Publication | undefined {
    const decisions = this.decisionsByItemId.get(item.id) ?? [];
    return latestByAt(decisions.filter((publication) => publication.revision === item.revision));
  }
}

export function claimsOnPublicDeeds(
  claims: readonly Claim[],
  publications: Publications,
): Claim[] {
  return claims.map((claim) => {
    const publicDeedId = publications.publicIdOf(claim.deedId);
    return publicDeedId === undefined ? claim : { ...claim, deedId: publicDeedId };
  });
}
