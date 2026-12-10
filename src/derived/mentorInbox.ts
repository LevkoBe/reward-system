import type {
  Achievement,
  Claim,
  Deed,
  Order,
  Reward,
} from "../data/data";
import type { OwnedItemTable } from "../rules/rules";
import type { EarnRecords } from "./EarnRecords";
import { isPublic, type Publications } from "./Publications";
import type { SpendRecords } from "./SpendRecords";

type ItemOf = { deeds: Deed; rewards: Reward; achievements: Achievement };
type OwnedRow = ItemOf[OwnedItemTable];

export type InboxEntry =
  | { kind: "publication"; table: OwnedItemTable; item: OwnedRow; replaced?: OwnedRow }
  | { kind: "claim"; claim: Claim; deed: Deed }
  | { kind: "order"; order: Order; reward: Reward; isApproved: boolean };

export interface InboxSources {
  itemsByTable: { [Table in OwnedItemTable]: readonly ItemOf[Table][] };
  publications: Publications;
  earnRecords: EarnRecords;
  spendRecords: SpendRecords;
}

function publicationEntries({ itemsByTable, publications }: InboxSources): InboxEntry[] {
  return (Object.keys(itemsByTable) as OwnedItemTable[]).flatMap((table) => {
    const rows: readonly OwnedRow[] = itemsByTable[table];
    const rowById = new Map(rows.map((row) => [row.id, row]));
    return rows
      .filter((row) => publications.isAwaitingDecision(row))
      .map((item): InboxEntry => ({
        kind: "publication",
        table,
        item,
        replaced: item.replacesId === undefined ? undefined : rowById.get(item.replacesId),
      }));
  });
}

function claimEntries({ itemsByTable, earnRecords }: InboxSources): InboxEntry[] {
  const deedById = new Map(itemsByTable.deeds.map((deed) => [deed.id, deed]));
  return earnRecords.openClaims().flatMap((claim): InboxEntry[] => {
    const deed = deedById.get(claim.deedId);
    return deed && isPublic(deed) ? [{ kind: "claim", claim, deed }] : [];
  });
}

function orderEntries({ itemsByTable, spendRecords }: InboxSources): InboxEntry[] {
  const rewardById = new Map(itemsByTable.rewards.map((reward) => [reward.id, reward]));
  return spendRecords.unitsInStates(new Set(["placed", "approved"])).flatMap((order): InboxEntry[] => {
    const reward = rewardById.get(order.rewardId);
    if (!reward) return [];
    return [{ kind: "order", order, reward, isApproved: spendRecords.orderState(order) === "approved" }];
  });
}

export function mentorInbox(sources: InboxSources): InboxEntry[] {
  return [...publicationEntries(sources), ...claimEntries(sources), ...orderEntries(sources)];
}
