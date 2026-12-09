import { defineSchema, field, table } from "@levkobe/c7one-dev/data";
import {
  plannedBacklogColumns,
  deedKinds,
  entryTypes,
  levelScales,
  offerAnswers,
  offerKinds,
  periods,
  roles,
  sides,
  verdicts,
  type AchievementRule,
} from "../rules/rules";

type StoredRow = Record<string, unknown>;

function withOrder(storedRow: StoredRow): StoredRow {
  return { order: 0, ...storedRow };
}

function withoutAcceptedAt({
  acceptedAt: _acceptedAt,
  ...storedRow
}: StoredRow): StoredRow {
  return storedRow;
}

export const schema = defineSchema({
  settings: table({
    groupName: field.text(),
    currencyName: field.text(),
    exchangeRate: field.number(),
    moneyName: field.text(),
    levelScale: field.choice(levelScales),
    adminPin: field.text().optional(),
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
      parentId: field.ref("categories").optional(),
      side: field.choice(sides),
      icon: field.icon(),
      color: field.color().optional(),
      order: field.number(),
    },
    { labelField: "name", version: 2, migrate: withOrder },
  ),
  deeds: table(
    {
      name: field.text(),
      categoryId: field.ref("categories"),
      kind: field.choice(deedKinds),
      bills: field.number(),
      goal: field.number().optional(),
      goalPeriod: field.choice(periods).optional(),
      prerequisiteId: field.ref("deeds").optional(),
      assigneeId: field.ref("members").optional(),
      recurrence: field.recurrence().optional(),
      boardColumn: field.choice(plannedBacklogColumns).optional(),
      order: field.number(),
      archived: field.boolean(),
    },
    { labelField: "name", version: 2, migrate: withOrder },
  ),
  rewards: table(
    {
      name: field.text(),
      categoryId: field.ref("categories"),
      cost: field.number(),
      gateAchievementId: field.ref("achievements").optional(),
      gateLevel: field.number().optional(),
      oneOff: field.boolean(),
      order: field.number(),
      archived: field.boolean(),
    },
    { labelField: "name", version: 2, migrate: withOrder },
  ),
  achievements: table(
    {
      name: field.text(),
      icon: field.icon(),
      rule: field.json<AchievementRule>(),
      bonusPerLevel: field.number(),
    },
    { labelField: "name" },
  ),
  claims: table(
    {
      memberId: field.ref("members"),
      deedId: field.ref("deeds"),
      sign: field.number(),
      at: field.datetime(),
      note: field.text().optional(),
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
