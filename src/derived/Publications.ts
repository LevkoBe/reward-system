import type { Deed, Member, Publication } from "../data/data";
import { isAdoptableByBankByTable, type OwnedItemTable, type Stage } from "../rules/rules";
import { deedCoinOf } from "./itemPrices";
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

export function isOffered(item: { stage: Stage }): boolean {
  return item.stage === "published" || isSponsored(item);
}

function revisionKeyOf(itemId: string, revision: number): string {
  return `${itemId}:${revision}`;
}

export function sponsorIdOf(item: OwnedItem): string | undefined {
  return isPublic(item) ? undefined : item.ownerId;
}

function isSponsoredByOtherThan(item: OwnedItem, memberId: string): boolean {
  return isSponsored(item) && item.ownerId !== memberId;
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
  private readonly everApprovedIds: Set<string>;
  private readonly latestDecisionByRevisionKey: Map<string, Publication>;

  constructor(publications: readonly Publication[]) {
    this.everApprovedIds = new Set(
      publications.filter((publication) => publication.verdict === "approved").map((publication) => publication.itemId),
    );
    const decisionsByRevisionKey = groupedBy(publications, (publication) => revisionKeyOf(publication.itemId, publication.revision));
    this.latestDecisionByRevisionKey = new Map(
      [...decisionsByRevisionKey].map(([revisionKey, decisions]) => [revisionKey, latestByAt(decisions)!]),
    );
  }

  wasEverApproved(item: OwnedItem): boolean {
    return this.everApprovedIds.has(item.id);
  }

  statusOf(item: OwnedItem): ItemStatus {
    if (isPublic(item)) return "public";
    if (isSponsored(item)) return "sponsored";
    if (item.stage === "private") return "draft";
    return this.latestDecision(item)?.verdict === "rejected" ? "declined" : "awaiting";
  }

  isAwaitingDecision(item: OwnedItem, table: OwnedItemTable): boolean {
    const isOffered = item.stage === "published" || (isSponsored(item) && isAdoptableByBankByTable[table]);
    return isOffered && this.latestDecision(item) === undefined;
  }

  currentApprovalOf(item: OwnedItem): Publication | undefined {
    const decision = this.latestDecision(item);
    return decision?.verdict === "approved" ? decision : undefined;
  }

  withApprovedFunding(deeds: readonly Deed[]): Deed[] {
    return deeds.map((deed) => {
      const approval = this.currentApprovalOf(deed);
      if (!approval) return deed;
      const coin = approval.price ? deedCoinOf(approval.price) : deed.coin;
      return { ...deed, payer: "bank", sponsorId: undefined, coin };
    });
  }

  storeDeedsOf(deeds: readonly Deed[], memberId: string): Deed[] {
    const isBankEntry = (deed: Deed) => isPublic(deed) && !deed.archived;
    const isSponsoredByOther = (deed: Deed) => isSponsoredByOtherThan(deed, memberId) && this.currentApprovalOf(deed) === undefined;
    return deeds.filter((deed) => isBankEntry(deed) || isSponsoredByOther(deed));
  }

  deedStatusOf(fundedDeed: Deed): ItemStatus {
    if (fundedDeed.payer === "bank") return "public";
    if (fundedDeed.stage === "private" && fundedDeed.payer === "sponsor") return "sponsored";
    return this.statusOf(fundedDeed);
  }

  inViewOf<Item extends OwnedItem>(items: readonly Item[], memberId: string): Item[] {
    const unadopted = items.filter((item) => !isPublic(item) && !this.wasEverApproved(item));
    const mine = unadopted.filter((item) => item.ownerId === memberId);
    const sponsoredByOthers = unadopted.filter((item) => isSponsoredByOtherThan(item, memberId));
    const replacedIds = new Set(mine.map((item) => item.replacesId));
    const publicItems = items.filter((item) => isPublic(item) && !replacedIds.has(item.id));
    return [...publicItems, ...sponsoredByOthers, ...mine];
  }

  private latestDecision(item: OwnedItem): Publication | undefined {
    return this.latestDecisionByRevisionKey.get(revisionKeyOf(item.id, item.revision));
  }
}
