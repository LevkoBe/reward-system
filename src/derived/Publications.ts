import type { Deed, Member, Publication } from "../data/data";
import { isAdoptableByBankByTable, type OwnedItemTable, type Stage } from "../rules/rules";
import { deedCoinOf } from "./itemPrices";
import { byAt, groupedBy, latestByAt } from "./rowMath";

export interface OwnedItem {
  id: string;
  ownerId?: string;
  stage: Stage;
  archived?: boolean;
  replacesId?: string;
  revision: number;
}

export type ItemStatus = "public" | "sponsored" | "draft" | "awaiting" | "declined";

export const deedPaymentKinds = ["bank", "sponsor", "awaiting", "declined", "offered", "unpaid"] as const;
export type DeedPaymentKind = (typeof deedPaymentKinds)[number];

export interface DeedPayment {
  kind: DeedPaymentKind;
  sponsorId?: string;
}

export function isPublic(item: { stage: Stage }): boolean {
  return item.stage === "public";
}

export function isSponsored(item: { stage: Stage }): boolean {
  return item.stage === "sponsored";
}

const unreviewedPaymentKindByStage: Partial<Record<Stage, DeedPaymentKind>> = { private: "unpaid", sponsored: "offered" };

export function unreviewedPaymentKindOf(fundedDeed: Pick<Deed, "payer" | "stage">): DeedPaymentKind | undefined {
  return fundedDeed.payer === "nobody" ? unreviewedPaymentKindByStage[fundedDeed.stage] : undefined;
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

export function isManagedBy(item: OwnedItem, member: Member): boolean {
  const isOwn = item.ownerId === member.id && !isPublic(item);
  return isOwn || (isMentor(member) && isPublic(item));
}

export function ownershipFor(member: Member) {
  return isMentor(member) ? publicOwnership : privateOwnership(member.id);
}

export function targetIdOf(item: OwnedItem): string {
  return item.replacesId ?? item.id;
}

export class Publications {
  private readonly latestApprovalById: Map<string, Publication>;
  private readonly latestDecisionByRevisionKey: Map<string, Publication>;
  private readonly sourceIdByPublicId: Map<string, string>;

  constructor(publications: readonly Publication[]) {
    const approvals = publications.filter((publication) => publication.verdict === "approved");
    this.latestApprovalById = new Map(
      [...groupedBy(approvals, (approval) => approval.itemId)].map(([itemId, itemApprovals]) => [itemId, latestByAt(itemApprovals)!]),
    );
    const latestApprovals = [...this.latestApprovalById.values()].sort(byAt);
    this.sourceIdByPublicId = new Map(
      latestApprovals.flatMap((approval) => (approval.publicId === undefined ? [] : [[approval.publicId, approval.itemId] as const])),
    );
    const decisionsByRevisionKey = groupedBy(publications, (publication) => revisionKeyOf(publication.itemId, publication.revision));
    this.latestDecisionByRevisionKey = new Map(
      [...decisionsByRevisionKey].map(([revisionKey, decisions]) => [revisionKey, latestByAt(decisions)!]),
    );
  }

  wasEverApproved(item: OwnedItem): boolean {
    return this.latestApprovalById.has(item.id);
  }

  statusOf(item: OwnedItem): ItemStatus {
    if (isPublic(item)) return "public";
    if (isSponsored(item)) return "sponsored";
    if (item.stage === "private") return "draft";
    return this.latestDecision(item)?.verdict === "rejected" ? "declined" : "awaiting";
  }

  isAwaitingDecision(item: OwnedItem, table: OwnedItemTable): boolean {
    const isOffered = item.stage === "published" || (isSponsored(item) && isAdoptableByBankByTable[table]);
    return isOffered && !item.archived && this.latestDecision(item) === undefined;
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
    return deeds.filter((deed) => isBankEntry(deed) || this.isInStoreSponsoredByOtherThan(deed, memberId));
  }

  sponsoredByOthersOf(deeds: readonly Deed[], memberId: string): Deed[] {
    return deeds.filter((deed) => this.isInStoreSponsoredByOtherThan(deed, memberId));
  }

  deedPaymentOf(fundedDeed: Deed): DeedPayment {
    if (fundedDeed.payer === "bank") return { kind: "bank" };
    if (fundedDeed.payer === "sponsor") return { kind: "sponsor", sponsorId: fundedDeed.sponsorId };
    const unreviewedKind = unreviewedPaymentKindOf(fundedDeed);
    if (unreviewedKind) return { kind: unreviewedKind };
    return { kind: this.latestDecision(fundedDeed)?.verdict === "rejected" ? "declined" : "awaiting" };
  }

  publicIdOf(item: OwnedItem): string | undefined {
    return this.latestApprovalById.get(item.id)?.publicId;
  }

  sourceIdOf(publicItem: OwnedItem): string | undefined {
    return this.sourceIdByPublicId.get(publicItem.id);
  }

  inViewOf<Item extends OwnedItem>(items: readonly Item[], memberId: string): Item[] {
    const unadopted = items.filter((item) => !isPublic(item) && !this.wasEverApproved(item));
    const mine = unadopted.filter((item) => item.ownerId === memberId);
    const sponsoredByOthers = unadopted.filter((item) => isSponsoredByOtherThan(item, memberId));
    const replacedIds = new Set(mine.map((item) => item.replacesId));
    const publicItems = items.filter((item) => isPublic(item) && !replacedIds.has(item.id));
    return [...publicItems, ...sponsoredByOthers, ...mine];
  }

  private isInStoreSponsoredByOtherThan(deed: Deed, memberId: string): boolean {
    return isSponsoredByOtherThan(deed, memberId) && !deed.archived && this.currentApprovalOf(deed) === undefined;
  }

  private latestDecision(item: OwnedItem): Publication | undefined {
    return this.latestDecisionByRevisionKey.get(revisionKeyOf(item.id, item.revision));
  }
}
