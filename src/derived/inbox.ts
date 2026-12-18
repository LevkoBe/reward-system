import type { Achievement, Claim, Deed, Member, Order, Reward, Submission } from "../data/data";
import type { OwnedItemTable } from "../rules/rules";
import type { EarnRecords } from "./EarnRecords";
import { bankPriceLookupOf } from "./itemPrices";
import { isMentor, isPublic, type OwnedItem, type Publications } from "./Publications";
import type { Purse } from "./Purse";
import { groupedBy, rowById } from "./rowMath";
import type { SpendRecords } from "./SpendRecords";

type ItemOf = { deeds: Deed; rewards: Reward; achievements: Achievement };
type OwnedRow = ItemOf[OwnedItemTable];

type PublicationEntry = {
  [Table in OwnedItemTable]: { kind: "publication"; table: Table; item: ItemOf[Table]; replaced?: ItemOf[Table] };
}[OwnedItemTable];

export type InboxEntry = { id: string } & (
  | PublicationEntry
  | { kind: "submission"; submission: Submission; lines: SubmissionLine[]; payout: Purse }
  | { kind: "order"; order: Order; reward: Reward; isApproved: boolean }
  | { kind: "sponsoredClaim"; claim: Claim; deed: Deed }
  | { kind: "sponsoredOrder"; order: Order; reward: Reward }
);

export interface SubmissionLine {
  deed: Deed;
  claims: Claim[];
  isMissed: boolean;
}

function lineKeyOf(claim: Claim): string {
  return `${claim.deedId}/${claim.cause === "miss" ? "missed" : "done"}`;
}

function submissionLinesOf(claims: readonly Claim[], deedById: ReadonlyMap<string, Deed>): SubmissionLine[] {
  return [...groupedBy(claims, lineKeyOf).values()].flatMap((lineClaims) => {
    const deed = deedById.get(lineClaims[0].deedId);
    return deed ? [{ deed, claims: lineClaims, isMissed: lineClaims[0].cause === "miss" }] : [];
  });
}

export interface InboxSources {
  itemsByTable: { [Table in OwnedItemTable]: readonly ItemOf[Table][] };
  publications: Publications;
  earnRecords: EarnRecords;
  spendRecords: SpendRecords;
}

function replacedItemOf<Row extends OwnedItem>(item: OwnedItem, rowById: ReadonlyMap<string, Row>): Row | undefined {
  return item.replacesId === undefined ? undefined : rowById.get(item.replacesId);
}

function publicationEntries({ itemsByTable, publications }: InboxSources): InboxEntry[] {
  return (Object.keys(itemsByTable) as OwnedItemTable[]).flatMap((table) => {
    const rows: readonly OwnedRow[] = itemsByTable[table];
    const byId = rowById<OwnedRow>(rows);
    return rows
      .filter((row) => publications.isAwaitingDecision(row, table))
      .map((item) => ({
        id: `${table}:${item.id}`,
        kind: "publication",
        table,
        item,
        replaced: replacedItemOf(item, byId),
      }) as InboxEntry);
  });
}

function sponsoredClaimEntries({ itemsByTable, earnRecords }: InboxSources, member: Member): InboxEntry[] {
  const deedById = rowById(itemsByTable.deeds);
  return earnRecords.openClaims().flatMap((claim): InboxEntry[] => {
    const deed = deedById.get(claim.deedId);
    const isSponsoredByMember = earnRecords.sponsorIdOf(claim.id) === member.id;
    return deed && isSponsoredByMember ? [{ id: claim.id, kind: "sponsoredClaim", claim, deed }] : [];
  });
}

function submissionEntries({ itemsByTable, earnRecords }: InboxSources): InboxEntry[] {
  const deedById = rowById(itemsByTable.deeds);
  const priceOfDeed = bankPriceLookupOf(itemsByTable.deeds);
  return earnRecords.openSubmissions().map((submission) => ({
    id: submission.id,
    kind: "submission",
    submission,
    lines: submissionLinesOf(earnRecords.paidClaimsOf(submission), deedById),
    payout: earnRecords.payoutOf(submission, priceOfDeed),
  }));
}

function orderEntries({ itemsByTable, spendRecords }: InboxSources, member: Member): InboxEntry[] {
  const rewardById = rowById(itemsByTable.rewards);
  return spendRecords.unitsInStates(new Set(["placed", "approved"])).flatMap((order): InboxEntry[] => {
    const reward = rewardById.get(order.rewardId);
    const isApproved = spendRecords.orderState(order) === "approved";
    if (!reward) return [];
    if (spendRecords.sponsorIdOf(order.id) === member.id) {
      return isApproved ? [] : [{ id: order.id, kind: "sponsoredOrder", order, reward }];
    }
    return isMentor(member) && isPublic(reward) ? [{ id: order.id, kind: "order", order, reward, isApproved }] : [];
  });
}

export function inboxOf(sources: InboxSources, member: Member): InboxEntry[] {
  const mentorEntries = isMentor(member) ? [...publicationEntries(sources), ...submissionEntries(sources)] : [];
  return [...mentorEntries, ...sponsoredClaimEntries(sources, member), ...orderEntries(sources, member)];
}
