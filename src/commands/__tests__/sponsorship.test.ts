import { describe, expect, it } from "vitest";
import type { Category, Claim, Deed, LedgerEntry, Member, Order, Publication, Review, Reward, Roll, SponsorReview, StepTick, Submission } from "../../data/data";
import {
  balance,
  earnRecordsOf,
  inboxOf,
  owedSponsorPayments,
  Publications,
  spendRecordsOf,
  storeDeedsOf,
} from "../../derived/derived";
import { addFromStore, addToCart, approvePublication, claim, placeOrder, reviewAsSponsor, settle, submit } from "../commands";
import { deedRow, memoryTable, nextTime, noDayWork, rewardRow, storeDeedRow } from "./memoryGroup";

const mentor = { id: "mentor", name: "Mentor", role: "admin" } as Member;
const ann = { id: "ann", name: "Ann", role: "player" } as Member;
const bob = { id: "bob", name: "Bob", role: "player" } as Member;

function sponsoredGroup() {
  const deeds: Deed[] = [
    deedRow({ id: "run", name: "Run", coin: "silver", ownerId: ann.id, stage: "sponsored", origin: "written", payer: "nobody", requestedPayer: "owner", repeat: "never" }),
  ];
  const rewards: Reward[] = [rewardRow({ id: "cake", name: "Cake", cost: 2, coin: "bronze", ownerId: ann.id, stage: "sponsored" })];
  const claims: Claim[] = [];
  const orders: Order[] = [];
  const ledger: LedgerEntry[] = [];
  const reviews: Review[] = [];
  const sponsorReviews: SponsorReview[] = [];
  const rolls: Roll[] = [];
  const publications: Publication[] = [];
  const submissions: Submission[] = [];
  const tables = {
    claims: memoryTable(claims),
    orders: memoryTable(orders),
    ledger: memoryTable(ledger),
    reviews: memoryTable(reviews),
    rolls: memoryTable(rolls),
    sponsorReviews: memoryTable(sponsorReviews),
    publications: memoryTable(publications),
    deeds: memoryTable(deeds),
    stepTicks: memoryTable<StepTick>([]),
    submissions: memoryTable(submissions),
  };
  const fundedDeeds = () => new Publications(publications).withApprovedFunding(deeds);
  const earn = () => earnRecordsOf({ claims, ledger, reviews, sponsorReviews, rolls, stepTicks: [], submissions, fundedDeeds: fundedDeeds() });
  const spend = () => spendRecordsOf({ orders, ledger, reviews, sponsorReviews, rewards, exchanges: [] });
  const owed = () =>
    owedSponsorPayments({ earnRecords: earn(), spendRecords: spend(), deeds: fundedDeeds(), rewards });
  const copyFor = (member: Member, storeDeed = deeds[0]) => addFromStore({ deeds: tables.deeds, categories: memoryTable<Category>([]) }, [], member.id, storeDeed, 0, nextTime());
  return {
    deeds,
    rewards,
    ledger,
    tables,
    earn,
    spend,
    owed,
    settle: () => settle(tables, owed(), nextTime()),
    copyFor,
    store: () => storeDeedsOf(fundedDeeds()),
    sponsoredByOthers: (member: Member) => new Publications(publications).sponsoredByOthersOf(deeds, member.id),
    claimOn: (member: Member, deed: Deed) => claim(tables, earn(), member.id, deed, 1, nextTime()),
    claimOnCopy: (member: Member) => claim(tables, earn(), member.id, copyFor(member), 1, nextTime()),
    submitFor: (member: Member) => submit(tables, earn(), member.id, noDayWork, nextTime()),
    inbox: (member: Member) =>
      inboxOf(
        {
          itemsByTable: { deeds: fundedDeeds(), rewards, achievements: [] },
          publications: new Publications(publications),
          earnRecords: earn(),
          spendRecords: spend(),
        },
        member,
      ),
  };
}

function kindsIn(entries: { kind: string }[]): string[] {
  return entries.map((entry) => entry.kind);
}

describe("a deed its author sponsors", () => {
  it("is listed among the deeds others sponsor for every player but its sponsor", () => {
    const group = sponsoredGroup();
    expect(group.sponsoredByOthers(bob).map((deed) => deed.id)).toEqual(["run"]);
    expect(group.sponsoredByOthers(ann)).toEqual([]);
  });

  it("copies its sponsor into the copy a player takes from the store", () => {
    const group = sponsoredGroup();
    expect(group.copyFor(bob)).toMatchObject({ ownerId: bob.id, origin: "store", payer: "sponsor", sponsorId: ann.id, coin: "silver" });
  });

  it("sends a claim on a player's copy to the sponsor's inbox only, and the sponsor's payment moves the coins once", () => {
    const group = sponsoredGroup();
    group.claimOnCopy(bob);
    expect(kindsIn(group.inbox(ann))).toEqual(["sponsoredClaim"]);
    expect(group.inbox(mentor)).toEqual([]);
    const [openClaim] = group.earn().openClaims(bob.id);
    reviewAsSponsor(group.tables, ann.id, openClaim.id, "approved", nextTime());
    expect(group.inbox(ann)).toEqual([]);
    group.settle();
    expect(balance(bob.id, group.ledger).prices()).toEqual([{ count: 1, coin: "silver" }]);
    expect(balance(ann.id, group.ledger).prices()).toEqual([{ count: -1, coin: "silver" }]);
    expect(group.earn().requestState(openClaim.id)).toBe("approved");
    expect(group.owed()).toEqual([]);
  });

  it("lets its sponsor settle a claim at no cost when it pays nothing", () => {
    const group = sponsoredGroup();
    group.deeds[0] = { ...group.deeds[0], coin: "none" };
    group.claimOnCopy(bob);
    const [openClaim] = group.earn().openClaims(bob.id);
    reviewAsSponsor(group.tables, ann.id, openClaim.id, "approved", nextTime());
    group.settle();
    expect(group.earn().requestState(openClaim.id)).toBe("approved");
    expect(balance(bob.id, group.ledger).isEmpty()).toBe(true);
    expect(balance(ann.id, group.ledger).isEmpty()).toBe(true);
    expect(group.owed()).toEqual([]);
  });

  it("ignores a verdict written by anyone but the sponsor", () => {
    const group = sponsoredGroup();
    group.claimOnCopy(bob);
    const [openClaim] = group.earn().openClaims(bob.id);
    reviewAsSponsor(group.tables, bob.id, openClaim.id, "approved", nextTime());
    expect(group.earn().requestState(openClaim.id)).toBe("pending");
    expect(group.owed()).toEqual([]);
  });

  it("never asks its sponsor to pay for their own claim", () => {
    const group = sponsoredGroup();
    group.claimOn(ann, group.deeds[0]);
    expect(group.inbox(ann)).toEqual([]);
    const [ownClaim] = group.earn().openClaims(ann.id);
    reviewAsSponsor(group.tables, ann.id, ownClaim.id, "approved", nextTime());
    expect(group.owed()).toEqual([]);
  });

  it("hands the author's own pending claims to the mentor once the bank adopts the deed, and leaves copies taken earlier with their sponsor", () => {
    const group = sponsoredGroup();
    group.claimOnCopy(bob);
    group.claimOn(ann, group.deeds[0]);
    approvePublication(
      { items: group.tables.deeds, publications: group.tables.publications },
      "deeds",
      group.deeds[0],
      { count: 1, coin: "gold" },
      nextTime(),
    );
    group.submitFor(ann);
    expect(kindsIn(group.inbox(ann))).toEqual(["sponsoredClaim"]);
    expect(kindsIn(group.inbox(mentor))).toEqual(["submission"]);
    expect(group.store().map((deed) => [deed.ownerId, deed.payer, deed.coin])).toEqual([
      [ann.id, "bank", "gold"],
      [bob.id, "sponsor", "silver"],
    ]);
  });

  it("sends a submitted claim on a copy of a bank deed to the mentor", () => {
    const group = sponsoredGroup();
    const bankDeed = storeDeedRow({ name: "Read", coin: "bronze" });
    group.claimOn(bob, group.copyFor(bob, bankDeed));
    expect(kindsIn(group.inbox(mentor))).toEqual([]);
    group.submitFor(bob);
    expect(kindsIn(group.inbox(mentor))).toContain("submission");
    expect(group.inbox(ann)).toEqual([]);
  });
});

describe("a reward its author sponsors", () => {
  function groupWithBobsOrder() {
    const group = sponsoredGroup();
    group.ledger.push({ id: "pocket", memberId: bob.id, type: "adjustment", amount: 5, coin: "bronze", at: nextTime() } as LedgerEntry);
    const reward = group.rewards[0];
    addToCart(group.tables, group.spend(), bob.id, reward, 1, () => 0, nextTime());
    placeOrder(group.tables, group.spend(), bob.id);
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
});
