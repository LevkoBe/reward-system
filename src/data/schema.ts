import { defineSchema, field, table, type Row } from "@levkobe/c7one-dev/data";
import { dueOnFor } from "../derived/duePeriods";
import {
  claimCauses,
  deedLists,
  entryTypes,
  levelScales,
  quadrantOfOldBacklogDeeds,
  offerAnswers,
  offerKinds,
  ownedItemTables,
  publicationVerdicts,
  repeats,
  roles,
  sides,
  stages,
  verdicts,
  type AchievementRule,
  type Side,
} from "../rules/rules";

type StoredRow = Record<string, unknown>;

function withOrder(storedRow: StoredRow): StoredRow {
  return { order: 0, ...storedRow };
}

function withLimitForOneOff({ oneOff, ...storedRow }: StoredRow): StoredRow {
  return oneOff === true ? { limit: 1, ...storedRow } : storedRow;
}

function withoutSponsorship({
  funding: _funding,
  pricing: _pricing,
  creatorId: _creatorId,
  ...storedRow
}: StoredRow): StoredRow {
  return storedRow;
}

function asPublic(storedRow: StoredRow): StoredRow {
  return { stage: "public", revision: 0, ...withoutSponsorship(storedRow) };
}

function asPlannedDeed({
  boardColumn: _boardColumn,
  recurrence: _recurrence,
  ...storedRow
}: StoredRow): StoredRow {
  if (storedRow.kind === "backlog") return { ...storedRow, kind: "note" };
  if (storedRow.kind === "scheduled")
    return { dueOn: dueOnFor("month", new Date()), ...storedRow };
  return storedRow;
}

function withListAndRepeat({
  kind,
  goalPeriod,
  dueOn,
  prerequisiteId: _prerequisiteId,
  assigneeId: _assigneeId,
  x: _x,
  y: _y,
  ...storedRow
}: StoredRow): StoredRow {
  const list = kind === "note" ? quadrantOfOldBacklogDeeds : "plan";
  if (kind === "habit") return { ...storedRow, list, repeat: goalPeriod ?? "day" };
  if (kind === "scheduled") return { ...storedRow, list, repeat: "never", dueOn };
  return { ...storedRow, list, repeat: "never" };
}

function withBacklogQuadrant(storedRow: StoredRow): StoredRow {
  return storedRow.list === "backlog" ? { ...storedRow, list: quadrantOfOldBacklogDeeds } : storedRow;
}

function migratedDeed(storedRow: StoredRow, storedVersion: number): StoredRow {
  const ordered = storedVersion < 2 ? withOrder(storedRow) : storedRow;
  const publicRow = storedVersion < 4 ? asPublic(asPlannedDeed(ordered)) : ordered;
  const listed = storedVersion < 5 ? withListAndRepeat(publicRow) : publicRow;
  return storedVersion < 6 ? withBacklogQuadrant(listed) : listed;
}

function asStepClaim(storedRow: StoredRow): StoredRow {
  return { cause: "step", ...storedRow };
}

function migratedReward(storedRow: StoredRow, storedVersion: number): StoredRow {
  const ordered = storedVersion < 2 ? withOrder(storedRow) : storedRow;
  return storedVersion < 4 ? asPublic(withLimitForOneOff(ordered)) : ordered;
}

function migratedAchievement(storedRow: StoredRow, storedVersion: number): StoredRow {
  return storedVersion < 3 ? asPublic(storedRow) : storedRow;
}

const ownership = {
  ownerId: field.ref("members").optional(),
  stage: field.choice(stages),
  replacesId: field.text().optional(),
  revision: field.number(),
};

function withoutAcceptedAt({
  acceptedAt: _acceptedAt,
  ...storedRow
}: StoredRow): StoredRow {
  return storedRow;
}

function isOnSide(side: Side) {
  return (category: Row) => category.side === side;
}

export const schema = defineSchema({
  settings: table({
    groupName: field.text(),
    currencyName: field.text(),
    exchangeRate: field.number(),
    moneyName: field.text(),
    levelScale: field.choice(levelScales),
    adminPin: field.text().optional(),
    rollBonus: field.number().optional(),
  }),
  members: table(
    {
      name: field.text(),
      email: field.text().optional(),
      role: field.choice(roles),
    },
    { labelField: "name" },
  ),
  profiles: table(
    {
      memberId: field.ref("members"),
      displayName: field.text().optional(),
      avatar: field.image().optional(),
    },
    { ownedBy: "memberId" },
  ),
  categories: table(
    {
      name: field.text(),
      parentId: field
        .ref("categories")
        .where((category, edited) => category.side === edited.side)
        .optional(),
      side: field.choice(sides),
      icon: field.icon(),
      color: field.color().optional(),
      order: field.number(),
    },
    {
      labelField: "name",
      parentField: "parentId",
      version: 2,
      migrate: withOrder,
    },
  ),
  deeds: table(
    {
      name: field.text(),
      categoryId: field.ref("categories").where(isOnSide("earn")).optional(),
      bills: field.number(),
      repeat: field.choice(repeats),
      dueOn: field.date().optional(),
      goal: field.number().optional(),
      limit: field.number().optional(),
      list: field.choice(deedLists),
      ...ownership,
      order: field.number(),
      archived: field.boolean(),
    },
    { labelField: "name", ownedBy: "ownerId", version: 6, migrate: migratedDeed },
  ),
  hiddenDeeds: table(
    {
      memberId: field.ref("members"),
      deedId: field.text(),
    },
    { ownedBy: "memberId" },
  ),
  rewards: table(
    {
      name: field.text(),
      categoryId: field.ref("categories").where(isOnSide("spend")),
      cost: field.number(),
      gateAchievementId: field.ref("achievements").optional(),
      gateLevel: field.number().optional(),
      limit: field.number().optional(),
      ...ownership,
      order: field.number(),
      archived: field.boolean(),
    },
    { labelField: "name", ownedBy: "ownerId", version: 4, migrate: migratedReward },
  ),
  achievements: table(
    {
      name: field.text(),
      icon: field.icon(),
      rule: field.json<AchievementRule>(),
      bonusPerLevel: field.number(),
      ...ownership,
    },
    { labelField: "name", ownedBy: "ownerId", version: 3, migrate: migratedAchievement },
  ),
  publications: table(
    {
      itemTable: field.choice(ownedItemTables),
      itemId: field.text(),
      revision: field.number(),
      verdict: field.choice(publicationVerdicts),
      publicId: field.text().optional(),
      at: field.datetime(),
    },
    { appendOnly: true },
  ),
  claims: table(
    {
      memberId: field.ref("members"),
      deedId: field.ref("deeds"),
      sign: field.number(),
      cause: field.choice(claimCauses),
      at: field.datetime(),
      note: field.text().optional(),
    },
    { ownedBy: "memberId", version: 2, migrate: asStepClaim },
  ),
  rolls: table(
    {
      memberId: field.ref("members"),
      deedId: field.ref("deeds"),
      at: field.datetime(),
    },
    { ownedBy: "memberId" },
  ),
  orders: table(
    {
      memberId: field.ref("members"),
      rewardId: field.ref("rewards"),
      placed: field.boolean(),
      at: field.datetime(),
    },
    { ownedBy: "memberId" },
  ),
  ideas: table(
    {
      memberId: field.ref("members"),
      name: field.text(),
      proposedPrice: field.number().optional(),
      note: field.text().optional(),
    },
    { ownedBy: "memberId" },
  ),
  offers: table(
    {
      fromId: field.ref("members"),
      toId: field.ref("members"),
      amount: field.number(),
      kind: field.choice(offerKinds),
      dueAt: field.date().optional(),
      replyToId: field.ref("offers").optional(),
      note: field.text().optional(),
    },
    { ownedBy: "fromId", version: 2, migrate: withoutAcceptedAt },
  ),
  acceptances: table(
    {
      offerId: field.ref("offers"),
      memberId: field.ref("members"),
      answer: field.choice(offerAnswers),
      at: field.datetime(),
    },
    { ownedBy: "memberId" },
  ),
  reviews: table(
    {
      requestId: field.text(),
      verdict: field.choice(verdicts),
      winnerId: field.ref("members").optional(),
      note: field.text().optional(),
      at: field.datetime(),
    },
    { appendOnly: true },
  ),
  ledger: table(
    {
      memberId: field.ref("members"),
      type: field.choice(entryTypes),
      amount: field.number(),
      requestId: field.text().optional(),
      achievementId: field.ref("achievements").optional(),
      level: field.number().optional(),
      counterpartId: field.ref("members").optional(),
      note: field.text().optional(),
      at: field.datetime(),
    },
    { appendOnly: true },
  ),
});
