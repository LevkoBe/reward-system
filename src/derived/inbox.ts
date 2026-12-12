import type { Achievement, Claim, Deed, Member, Order, Reward } from "../data/data";
import type { OwnedItemTable } from "../rules/rules";
import type { EarnRecords } from "./EarnRecords";
import { isMentor, isPublic, type Publications } from "./Publications";
import { rowById } from "./rowMath";
import type { SpendRecords } from "./SpendRecords";

type ItemOf = { deeds: Deed; rewards: Reward; achievements: Achievement };
type OwnedRow = ItemOf[OwnedItemTable];

export type InboxEntry = { id: string } & (
  | { kind: "publication"; table: OwnedItemTable; item: OwnedRow; replaced?: OwnedRow }
  | { kind: "claim"; claim: Claim; deed: Deed }
  | { kind: "order"; order: Order; reward: Reward; isApproved: boolean }
  | { kind: "sponsoredClaim"; claim: Claim; deed: Deed }
  | { kind: "sponsoredOrder"; order: Order; reward: Reward }
);

export interface InboxSources {
  itemsByTable: { [Table in OwnedItemTable]: readonly ItemOf[Table][] };
  publications: Publications;
  earnRecords: EarnRecords;
  spendRecords: SpendRecords;
}

function publicationEntries({ itemsByTable, publications }: InboxSources): InboxEntry[] {
  return (Object.keys(itemsByTable) as OwnedItemTable[]).flatMap((table) => {
    const rows: readonly OwnedRow[] = itemsByTable[table];
    const byId = rowById<OwnedRow>(rows);
    return rows
      .filter((row) => publications.isAwaitingDecision(row, table))
      .map((item): InboxEntry => ({
        id: `${table}:${item.id}`,
        kind: "publication",
        table,
        item,
        replaced: item.replacesId === undefined ? undefined : byId.get(item.replacesId),
      }));
  });
}

function claimEntries({ itemsByTable, earnRecords }: InboxSources, member: Member): InboxEntry[] {
  const deedById = rowById(itemsByTable.deeds);
  return earnRecords.openClaims().flatMap((claim): InboxEntry[] => {
    const deed = deedById.get(claim.deedId);
    const sponsorId = earnRecords.sponsorIdOf(claim.id);
    if (!deed) return [];
    if (sponsorId === member.id) return [{ id: claim.id, kind: "sponsoredClaim", claim, deed }];
    return isMentor(member) && isPublic(deed) ? [{ id: claim.id, kind: "claim", claim, deed }] : [];
  });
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
  const publicationsToDecide = isMentor(member) ? publicationEntries(sources) : [];
  return [...publicationsToDecide, ...claimEntries(sources, member), ...orderEntries(sources, member)];
}
