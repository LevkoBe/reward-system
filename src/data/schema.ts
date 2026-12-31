import { cronDayParts, defineSchema, field, table, type Row } from "@levkobe/c7one-dev/data";
import { nextOrder } from "../derived/catalogOrder";
import { dueOnFor } from "../derived/duePeriods";
import {
  isSharedOrOwnedBy,
  newCategoryIcon,
  claimCauses,
  buildingKinds,
  kingdomOrderKinds,
  campaignKinds,
  seasons,
  coinKinds,
  troopKinds,
  copperValueOf,
  deedCoins,
  deedOrigins,
  deedPayers,
  defaultBonusRate,
  nearestCoinOf,
  entryTypes,
  levelScales,
  giftAnswers,
  ownedItemTables,
  publicationVerdicts,
  repeats,
  requestedPayers,
  sponsorVerdicts,
  roles,
  sides,
  stages,
  verdicts,
  warriorSymbolFields,
  isAchievementRule,
  type AchievementRule,
  type Priorities,
  type Strategy,
  type CoinKind,
  type Price,
  type Side,
} from "../rules/rules";

type StoredRow = Record<string, unknown>;

export function withoutFields(...fieldNames: readonly string[]) {
  return (storedRow: StoredRow): StoredRow =>
    Object.fromEntries(Object.entries(storedRow).filter(([fieldName]) => !fieldNames.includes(fieldName)));
}

function withOrder(storedRow: StoredRow): StoredRow {
  return { order: 0, ...storedRow };
}

function asPublic(storedRow: StoredRow): StoredRow {
  return { stage: "public", revision: 0, ...withoutFields("funding", "pricing", "creatorId")(storedRow) };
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

function withRepeat({
  kind,
  goalPeriod,
  dueOn,
  prerequisiteId: _prerequisiteId,
  assigneeId: _assigneeId,
  x: _x,
  y: _y,
  ...storedRow
}: StoredRow): StoredRow {
  if (kind === "habit") return { ...storedRow, repeat: goalPeriod ?? "day" };
  if (kind === "scheduled") return { ...storedRow, repeat: "never", dueOn };
  return { ...storedRow, repeat: "never" };
}

function migratedDeed(storedRow: StoredRow, storedVersion: number): StoredRow {
  const ordered = storedVersion < 2 ? withOrder(storedRow) : storedRow;
  const publicRow = storedVersion < 4 ? asPublic(asPlannedDeed(ordered)) : ordered;
  const repeating = storedVersion < 5 ? withRepeat(publicRow) : publicRow;
  const coined = storedVersion < 7 ? withCoinFromBills(repeating) : repeating;
  const withoutGoal = storedVersion < 8 ? withoutFields("goal", "limit")(coined) : coined;
  const funded = storedVersion < 9 ? withFundingOfOwner(withoutGoal) : withoutGoal;
  const sponsored = storedVersion < 10 ? withSponsoring(funded) : funded;
  const estimated = storedVersion < 11 ? withEstimateInMinutes(sponsored) : sponsored;
  const payerRequested = storedVersion < 12 ? withRequestedPayer(estimated) : estimated;
  const withoutList = storedVersion < 13 ? withoutFields("list")(payerRequested) : payerRequested;
  const withoutDoOn = storedVersion < 14 ? withoutFields("doOn")(withoutList) : withoutList;
  const draftsUnpriced = storedVersion < 15 ? withoutDraftPrice(withoutDoOn) : withoutDoOn;
  return storedVersion < 16 ? withoutFields("authorId")(draftsUnpriced) : draftsUnpriced;
}

function withoutDraftPrice(storedRow: StoredRow): StoredRow {
  const isDraft = storedRow.origin === "written" && storedRow.stage === "private";
  return isDraft ? { ...storedRow, coin: "none" } : storedRow;
}

const requestedPayerByOwnDeedStage: Record<string, string> = {
  published: "bank",
  sponsored: "owner",
  private: "nobody",
};

function withRequestedPayer({ sponsoring: _sponsoring, ...storedRow }: StoredRow): StoredRow {
  const isOwnWrittenDeed = storedRow.origin === "written" && storedRow.ownerId !== undefined;
  const requestedPayer = isOwnWrittenDeed ? requestedPayerByOwnDeedStage[String(storedRow.stage)] ?? "nobody" : "bank";
  return { ...storedRow, requestedPayer };
}

function withSponsoring(storedRow: StoredRow): StoredRow {
  return { sponsoring: storedRow.stage === "sponsored", ...storedRow };
}

const minutesPerOldEstimateUnit: Record<string, number> = { minute: 1, hour: 60, day: 24 * 60 };

function withEstimateInMinutes({ estimate, estimateUnit, ...storedRow }: StoredRow): StoredRow {
  if (typeof estimate !== "number") return storedRow;
  return { ...storedRow, estimate: estimate * (minutesPerOldEstimateUnit[String(estimateUnit)] ?? 1) };
}

function withFundingOfOwner({ replacesId: _replacesId, ...storedRow }: StoredRow): StoredRow {
  return { origin: "written", payer: storedRow.ownerId === undefined ? "bank" : "nobody", ...storedRow };
}

function withCoinFromBills({ bills, ...storedRow }: StoredRow): StoredRow {
  return { ...storedRow, coin: nearestCoinOf(Number(bills ?? 0)) };
}

function withAmountsInBronze(coinField: string) {
  return (storedRow: StoredRow): StoredRow => ({ [coinField]: "bronze", ...storedRow });
}

function withFeeOfOneReceivedCoin(storedRow: StoredRow): StoredRow {
  return { fee: copperValueOf(storedRow.to as CoinKind), ...storedRow };
}

function asStepClaim(storedRow: StoredRow): StoredRow {
  return { cause: "step", ...storedRow };
}

function migratedReward(storedRow: StoredRow, storedVersion: number): StoredRow {
  const ordered = storedVersion < 2 ? withOrder(storedRow) : storedRow;
  const publicRow = storedVersion < 4 ? asPublic(withoutFields("oneOff")(ordered)) : ordered;
  const coined = storedVersion < 5 ? withAmountsInBronze("coin")(publicRow) : publicRow;
  return storedVersion < 6 ? withoutFields("limit")(coined) : coined;
}

function withDefaultBonusRate(storedRow: StoredRow): StoredRow {
  return { ...withoutFields("bonusPerLevel", "coin")(storedRow), bonusRate: defaultBonusRate };
}

const ruleInDeedPeriodsByType: Partial<Record<string, (rule: StoredRow) => StoredRow>> = {
  streak: (rule) => ({ ...rule, scope: "eachDeed" }),
  parallelStreaks: ({ days, ...rule }) => ({ ...rule, streakLength: days }),
};

function withStreaksInDeedPeriods(storedRow: StoredRow): StoredRow {
  const rule = { ...(storedRow.rule as StoredRow | undefined) };
  return { ...storedRow, rule: ruleInDeedPeriodsByType[String(rule.type)]?.(rule) ?? rule };
}

function migratedAchievement(storedRow: StoredRow, storedVersion: number): StoredRow | undefined {
  const streaksConverted = storedVersion < 7 ? withStreaksInDeedPeriods(storedRow) : storedRow;
  if (!isAchievementRule(streaksConverted.rule)) return undefined;
  const publicRow = storedVersion < 3 ? asPublic(streaksConverted) : streaksConverted;
  return storedVersion < 5 ? withDefaultBonusRate(publicRow) : publicRow;
}

const publicationState = {
  ownerId: field.ref("members").optional(),
  stage: field.choice(stages),
  revision: field.number(),
};

const ownership = {
  ...publicationState,
  replacesId: field.text().optional(),
};

const deedOwnership = {
  ...publicationState,
  origin: field.choice(deedOrigins),
  payer: field.choice(deedPayers),
  sponsorId: field.ref("members").optional(),
};

function withSymbolPerCoin({ symbol, ...storedRow }: StoredRow): StoredRow {
  if (typeof symbol !== "string" || symbol === "") return storedRow;
  return { ...storedRow, ...Object.fromEntries(warriorSymbolFields.map((fieldName) => [fieldName, symbol])) };
}

function isOfferedOnSide(side: Side) {
  return (category: Row, editedRow: Partial<Row>) => category.side === side && isSharedOrOwnedBy(category.ownerId, editedRow.ownerId);
}

function isOfferedAsParent(category: Row, editedRow: Partial<Row>): boolean {
  return isOfferedOnSide(editedRow.side as Side)(category, editedRow);
}

function newCategoryOn(side: Side) {
  return (name: string, editedRow: Partial<Row>, categories: readonly Row[]): StoredRow => ({
    name,
    side,
    icon: newCategoryIcon,
    order: nextOrder(categories.map((category) => ({ order: Number(category.order) }))),
    ownerId: editedRow.ownerId,
  });
}

function newCategoryBesideEdited(name: string, editedRow: Partial<Row>, categories: readonly Row[]): StoredRow {
  return newCategoryOn(editedRow.side as Side)(name, editedRow, categories);
}

export const scheduleParts = cronDayParts;

export const schema = defineSchema({
  settings: table(
    {
      groupName: field.text(),
      currencyName: field.text(),
      moneyName: field.text(),
      levelScale: field.choice(levelScales),
      adminPin: field.text().optional(),
      rollBonus: field.number().optional(),
      rollBonusCoin: field.choice(coinKinds).optional(),
      starBonus: field.number().optional(),
      starBonusCoin: field.choice(coinKinds).optional(),
      exchangeFee: field.number().optional(),
    },
    { version: 2, migrate: withoutFields("exchangeRate") },
  ),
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
      copperSymbol: field.text().optional(),
      bronzeSymbol: field.text().optional(),
      silverSymbol: field.text().optional(),
      goldSymbol: field.text().optional(),
      uniqueSymbol: field.text().optional(),
      color: field.color().optional(),
    },
    { ownedBy: "memberId", version: 2, migrate: withSymbolPerCoin },
  ),
  categories: table(
    {
      name: field.text(),
      parentId: field
        .ref("categories")
        .where(isOfferedAsParent)
        .creatable(newCategoryBesideEdited)
        .optional(),
      side: field.choice(sides),
      icon: field.icon(),
      color: field.color().optional(),
      order: field.number(),
      ownerId: field.ref("members").optional(),
    },
    {
      labelField: "name",
      parentField: "parentId",
      ownedBy: "ownerId",
      version: 2,
      migrate: withOrder,
    },
  ),
  deeds: table(
    {
      name: field.text(),
      examples: field.textList().optional(),
      steps: field.textList().optional(),
      tags: field.textList().optional(),
      categoryId: field.ref("categories").where(isOfferedOnSide("earn")).creatable(newCategoryOn("earn")).optional(),
      coin: field.choice(deedCoins),
      repeat: field.choice(repeats),
      schedule: field.cron(scheduleParts).optional(),
      dueOn: field.date().optional(),
      estimate: field.duration().optional(),
      requestedPayer: field.choice(requestedPayers),
      ...deedOwnership,
      order: field.number(),
      archived: field.boolean(),
      starred: field.boolean().optional(),
      createdAt: field.datetime().optional(),
    },
    { labelField: "name", ownedBy: "ownerId", version: 16, migrate: migratedDeed },
  ),
  rewards: table(
    {
      name: field.text(),
      examples: field.textList().optional(),
      tags: field.textList().optional(),
      categoryId: field.ref("categories").where(isOfferedOnSide("spend")).creatable(newCategoryOn("spend")).optional(),
      cost: field.number(),
      coin: field.choice(coinKinds),
      priceCap: field.number().optional(),
      gateAchievementId: field.ref("achievements").optional(),
      gateLevel: field.number().optional(),
      ...ownership,
      order: field.number(),
      archived: field.boolean(),
    },
    { labelField: "name", ownedBy: "ownerId", version: 6, migrate: migratedReward },
  ),
  achievements: table(
    {
      name: field.text(),
      icon: field.icon(),
      rule: field.json<AchievementRule>(),
      bonusRate: field.number(),
      ...ownership,
    },
    { labelField: "name", ownedBy: "ownerId", version: 7, migrate: migratedAchievement },
  ),
  publications: table(
    {
      itemTable: field.choice(ownedItemTables),
      itemId: field.text(),
      revision: field.number(),
      verdict: field.choice(publicationVerdicts),
      publicId: field.text().optional(),
      price: field.json<Price>().optional(),
      at: field.datetime(),
    },
    { appendOnly: true },
  ),
  itemEdits: table(
    {
      itemTable: field.choice(ownedItemTables),
      itemId: field.text(),
      ownerId: field.ref("members"),
      name: field.text(),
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
      shareBefore: field.number().optional(),
      shareAfter: field.number().optional(),
      at: field.datetime(),
      note: field.text().optional(),
    },
    { ownedBy: "memberId", version: 2, migrate: asStepClaim },
  ),
  submissions: table(
    {
      memberId: field.ref("members"),
      at: field.datetime(),
    },
    { ownedBy: "memberId" },
  ),
  stepTicks: table(
    {
      memberId: field.ref("members"),
      deedId: field.ref("deeds"),
      step: field.text(),
      at: field.datetime(),
    },
    { ownedBy: "memberId" },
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
      coin: field.choice(coinKinds).optional(),
      note: field.text().optional(),
    },
    { ownedBy: "memberId" },
  ),
  gifts: table(
    {
      fromId: field.ref("members"),
      toId: field.ref("members"),
      amount: field.number(),
      coin: field.choice(coinKinds),
      note: field.text().optional(),
    },
    { ownedBy: "fromId" },
  ),
  announcements: table(
    {
      memberId: field.ref("members"),
      text: field.text(),
      deedId: field.ref("deeds").optional(),
      at: field.datetime(),
    },
    { ownedBy: "memberId" },
  ),
  giftAnswers: table(
    {
      giftId: field.ref("gifts"),
      memberId: field.ref("members"),
      answer: field.choice(giftAnswers),
      at: field.datetime(),
    },
    { ownedBy: "memberId" },
  ),
  reviews: table(
    {
      requestId: field.text(),
      verdict: field.choice(verdicts),
      note: field.text().optional(),
      at: field.datetime(),
    },
    { appendOnly: true },
  ),
  sponsorReviews: table(
    {
      memberId: field.ref("members"),
      requestId: field.text(),
      verdict: field.choice(sponsorVerdicts),
      at: field.datetime(),
    },
    { ownedBy: "memberId" },
  ),
  exchanges: table(
    {
      memberId: field.ref("members"),
      from: field.choice(coinKinds),
      to: field.choice(coinKinds),
      giveCount: field.number(),
      fee: field.number(),
      at: field.datetime(),
    },
    { ownedBy: "memberId", version: 2, migrate: withFeeOfOneReceivedCoin },
  ),
  campaigns: table(
    {
      memberId: field.ref("members"),
      kind: field.choice(campaignKinds),
      squares: field.json<number[]>(),
      at: field.datetime(),
    },
    { ownedBy: "memberId" },
  ),
  kingdomGames: table({
    game: field.number(),
    season: field.choice(seasons),
    startsAt: field.datetime(),
  }),
  kingdomOrders: table(
    {
      memberId: field.ref("members"),
      game: field.number(),
      kind: field.choice(kingdomOrderKinds),
      squares: field.json<number[]>(),
      coin: field.choice(troopKinds).optional(),
      strategy: field.json<Strategy>().optional(),
      priorities: field.json<Priorities>().optional(),
      building: field.choice(buildingKinds).optional(),
      at: field.datetime(),
    },
    { ownedBy: "memberId" },
  ),
  kingdomCheckpoints: table({
    game: field.number(),
    dawn: field.datetime(),
    memberId: field.ref("members").optional(),
    state: field.text(),
  }),
  trophies: table({
    game: field.number(),
    season: field.choice(seasons),
    winnerId: field.ref("members"),
    ownerIds: field.json<string[]>(),
    ownerBySquare: field.text(),
    at: field.datetime(),
  }),
  ledger: table(
    {
      memberId: field.ref("members"),
      type: field.choice(entryTypes),
      amount: field.number(),
      coin: field.choice(coinKinds),
      requestId: field.text().optional(),
      achievementId: field.ref("achievements").optional(),
      level: field.number().optional(),
      counterpartId: field.ref("members").optional(),
      note: field.text().optional(),
      at: field.datetime(),
    },
    { appendOnly: true, version: 2, migrate: withAmountsInBronze("coin") },
  ),
});
