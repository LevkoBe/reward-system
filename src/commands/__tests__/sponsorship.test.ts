import { describe, expect, it } from "vitest";
import type { Claim, Deed, LedgerEntry, Member, Order, Publication, Review, Reward, Roll, SponsorReview } from "../../data/data";
import {
  balance,
  earnRecordsOf,
  inboxOf,
  isSponsorshipUsedUp,
  owedSponsorPayments,
  Publications,
  spendRecordsOf,
  standingOf,
} from "../../derived/derived";
import { addToCart, approvePublication, claim, placeOrder, reviewAsSponsor, settle } from "../commands";
import { deedRow, memoryTable, nextTime, rewardRow } from "./memoryGroup";

const mentor = { id: "mentor", name: "Mentor", role: "admin" } as Member;
const ann = { id: "ann", name: "Ann", role: "player" } as Member;
const bob = { id: "bob", name: "Bob", role: "player" } as Member;
const carol = { id: "carol", name: "Carol", role: "player" } as Member;

function sponsoredGroup() {
  const deeds: Deed[] = [deedRow({ id: "run", name: "Run", coin: "silver", ownerId: ann.id, stage: "sponsored", repeat: "never" })];
  const rewards: Reward[] = [rewardRow({ id: "cake", name: "Cake", cost: 2, coin: "bronze", ownerId: ann.id, stage: "sponsored" })];
  const claims: Claim[] = [];
  const orders: Order[] = [];
  const ledger: LedgerEntry[] = [];
  const reviews: Review[] = [];
  const sponsorReviews: SponsorReview[] = [];
  const rolls: Roll[] = [];
  const publications: Publication[] = [];
  const tables = {
    claims: memoryTable(claims),
    orders: memoryTable(orders),
    ledger: memoryTable(ledger),
    reviews: memoryTable(reviews),
    rolls: memoryTable(rolls),
    sponsorReviews: memoryTable(sponsorReviews),
    publications: memoryTable(publications),
    deeds: memoryTable(deeds),
  };
  const earn = () =>
    earnRecordsOf({ claims, ledger, reviews, sponsorReviews, rolls, deeds, publications: new Publications(publications) });
  const spend = () => spendRecordsOf({ orders, ledger, reviews, sponsorReviews, rewards, exchanges: [] });
  const owed = () =>
    owedSponsorPayments({ earnRecords: earn(), spendRecords: spend(), deeds, rewards });
  return {
    deeds,
    rewards,
    ledger,
    tables,
    earn,
    spend,
    owed,
    settle: () => settle(tables, owed(), nextTime()),
    claimRun: (member: Member, deed = deeds[0]) => claim(tables, earn(), member.id, deed, 1, nextTime()),
    inbox: (member: Member) =>
      inboxOf(
        {
          itemsByTable: { deeds, rewards, achievements: [] },
          publications: new Publications(publications),
          earnRecords: earn(),
          spendRecords: spend(),
        },
        member,
      ),
    standingFor: (member: Member) =>
      standingOf(deeds[0], { memberId: member.id, records: earn(), hiddenIds: new Set(), now: new Date() }),
  };
}

function kindsIn(entries: { kind: string }[]): string[] {
  return entries.map((entry) => entry.kind);
}

describe("a deed its author sponsors", () => {
  it("sends another player's claim to the sponsor's inbox only, and the sponsor's payment moves the coins once", () => {
    const group = sponsoredGroup();
    group.claimRun(bob);
    expect(kindsIn(group.inbox(ann))).toEqual(["sponsoredClaim"]);
    expect(kindsIn(group.inbox(mentor))).toEqual(["publication"]);
    const [openClaim] = group.earn().openClaims(bob.id);
    reviewAsSponsor(group.tables, ann.id, openClaim.id, "approved", nextTime());
    expect(group.inbox(ann)).toEqual([]);
    group.settle();
    expect(balance(bob.id, group.ledger).prices()).toEqual([{ count: 1, coin: "silver" }]);
    expect(balance(ann.id, group.ledger).prices()).toEqual([{ count: -1, coin: "silver" }]);
    expect(group.earn().requestState(openClaim.id)).toBe("approved");
    expect(group.owed()).toEqual([]);
  });

  it("ignores a verdict written by anyone but the sponsor", () => {
    const group = sponsoredGroup();
    group.claimRun(bob);
    const [openClaim] = group.earn().openClaims(bob.id);
    reviewAsSponsor(group.tables, bob.id, openClaim.id, "approved", nextTime());
    expect(group.earn().requestState(openClaim.id)).toBe("pending");
    expect(group.owed()).toEqual([]);
  });

  it("never asks its sponsor to pay for their own claim", () => {
    const group = sponsoredGroup();
    group.claimRun(ann);
    expect(group.inbox(ann)).toEqual([]);
    const [ownClaim] = group.earn().openClaims(ann.id);
    reviewAsSponsor(group.tables, ann.id, ownClaim.id, "approved", nextTime());
    expect(group.owed()).toEqual([]);
  });

  it("hands pending claims to the mentor once the bank adopts the deed", () => {
    const group = sponsoredGroup();
    group.claimRun(bob);
    approvePublication(
      { items: group.tables.deeds, publications: group.tables.publications },
      "deeds",
      group.deeds[0],
      { count: 1, coin: "gold" },
      nextTime(),
    );
    expect(group.inbox(ann)).toEqual([]);
    expect(kindsIn(group.inbox(mentor))).toEqual(["claim"]);
  });

  it("disappears for others once its limit is used up, but stays for its sponsor and whoever claimed it", () => {
    const group = sponsoredGroup();
    group.deeds[0] = { ...group.deeds[0], limit: 1 };
    group.claimRun(bob);
    expect(group.standingFor(carol)).toBe("hidden");
    expect(group.standingFor(bob)).not.toBe("hidden");
    expect(group.standingFor(ann)).not.toBe("hidden");
  });
});

describe("a reward its author sponsors", () => {
  function groupWithBobsOrder() {
    const group = sponsoredGroup();
    group.ledger.push({ id: "pocket", memberId: bob.id, type: "adjustment", amount: 5, coin: "bronze", at: nextTime() } as LedgerEntry);
    const reward = group.rewards[0];
    addToCart(group.tables, group.spend(), bob.id, reward, 1, () => 0, nextTime());
    placeOrder(group.tables, group.spend(), bob.id, group.rewards);
    return group;
  }

  it("sends an order to its author, and delivering it moves the buyer's coins to the author", () => {
    const group = groupWithBobsOrder();
    expect(kindsIn(group.inbox(ann))).toEqual(["sponsoredOrder"]);
    expect(kindsIn(group.inbox(mentor))).not.toContain("order");
    const [order] = group.spend().unitsInStates(new Set(["placed"]), bob.id);
    reviewAsSponsor(group.tables, ann.id, order.id, "approved", nextTime());
    group.settle();
    expect(group.spend().orderState(order)).toBe("delivered");
    expect(balance(bob.id, group.ledger).prices()).toEqual([{ count: 3, coin: "bronze" }]);
    expect(balance(ann.id, group.ledger).prices()).toEqual([{ count: 2, coin: "bronze" }]);
  });

  it("can't be bought by its own author", () => {
    const group = sponsoredGroup();
    addToCart(group.tables, group.spend(), ann.id, group.rewards[0], 1, () => 0, nextTime());
    expect(group.spend().cartUnits(ann.id)).toEqual([]);
  });

  it("disappears for others once its limit is taken, but not for the buyer", () => {
    const group = sponsoredGroup();
    group.rewards[0] = { ...group.rewards[0], limit: 1 };
    group.ledger.push({ id: "pocket", memberId: bob.id, type: "adjustment", amount: 5, coin: "bronze", at: nextTime() } as LedgerEntry);
    addToCart(group.tables, group.spend(), bob.id, group.rewards[0], 1, () => 0, nextTime());
    placeOrder(group.tables, group.spend(), bob.id, group.rewards);
    const isUsedUpFor = (member: Member) =>
      isSponsorshipUsedUp(group.rewards[0], member.id, {
        hasRoom: () => group.spend().hasRoomFor(group.rewards[0], member.id),
        hasRequested: () => group.spend().hasOrdered(group.rewards[0], member.id),
      });
    expect(isUsedUpFor(carol)).toBe(true);
    expect(isUsedUpFor(bob)).toBe(false);
    expect(isUsedUpFor(ann)).toBe(false);
  });
});
