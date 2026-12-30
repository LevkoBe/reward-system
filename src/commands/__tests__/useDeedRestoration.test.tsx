import { act } from "react";
import { expect, it } from "vitest";
import { useRows, useTable } from "../../data/data";
import { deletedDeedsByOwnerId } from "../../derived/derived";
import { mountedInGroup, startEachTestWithEmptyBrowser } from "../../session/__tests__/mountedInGroup";
import { useCatalogItemRemoval, useDeedRestoration, useEarnRecords, useMemberAchievements, useMemberStats, useWorksheet } from "../commands";
import { deedRow, storeDeedRow } from "./memoryGroup";

const ann = "ann";

function useRestorationPage() {
  const deeds = useRows("deeds");
  const records = useEarnRecords();
  return {
    deeds,
    claims: useTable("claims"),
    submissions: useTable("submissions"),
    reviews: useTable("reviews"),
    achievementTable: useTable("achievements"),
    writer: useTable("deeds"),
    removeDeed: useCatalogItemRemoval("deeds"),
    restoreDeeds: useDeedRestoration(),
    worksheet: useWorksheet(ann),
    stats: useMemberStats(ann),
    achievements: useMemberAchievements(ann),
    achievementRows: useRows("achievements"),
    deletedByOwnerId: deletedDeedsByOwnerId(deeds, [ann], records),
  };
}

startEachTestWithEmptyBrowser();

async function groupWithCompletedDeed() {
  const page = await mountedInGroup(useRestorationPage);
  const { current } = page;
  await act(async () => {
    const { id: deedId } = current().writer.insert(deedRow({ name: "Read", ownerId: ann, repeat: "day" }));
    current().writer.insert(deedRow({ name: "Idle", ownerId: ann }));
    current().writer.insert(storeDeedRow({ name: "Common" }));
    current().achievementTable.insert({
      name: "Steady",
      icon: "flame",
      rule: { type: "streak", scope: "eachDeed", levels: [1] },
      bonusRate: 0,
      stage: "public",
      revision: 0,
    });
    current().claims.insert({ memberId: ann, deedId, sign: 1, cause: "step", at: new Date(Date.now() - 1000).toISOString() });
    const submission = current().submissions.insert({ memberId: ann, at: new Date().toISOString() });
    current().reviews.insert({ requestId: submission.id, verdict: "approved", at: new Date().toISOString() });
  });
  const deedNamed = (name: string) => current().deeds.find((deed) => deed.name === name)!;
  const progress = () => ({ bestStreak: current().stats.bestStreak(), level: current().achievements.progressOf(current().achievementRows[0]).level });
  return { ...page, deedNamed, progress };
}

it("keeps a player's streak and achievements when a completed deed is deleted", async () => {
  const { current, deedNamed, progress, unmount } = await groupWithCompletedDeed();
  expect(progress()).toEqual({ bestStreak: 1, level: 1 });

  await act(async () => current().removeDeed(deedNamed("Read")));

  expect(current().worksheet.map(({ name }) => name)).toEqual(["Idle"]);
  expect(progress()).toEqual({ bestStreak: 1, level: 1 });
  unmount();
});

it("lists a player's deleted deed with its completions and returns it to their list", async () => {
  const { current, deedNamed, unmount } = await groupWithCompletedDeed();
  await act(async () => current().removeDeed(deedNamed("Read")));
  const deletedDeeds = current().deletedByOwnerId.get(ann)!;
  expect(deletedDeeds.map(({ deed, completions }) => [deed.name, completions])).toEqual([["Read", 1]]);

  await act(async () => current().restoreDeeds(deletedDeeds.map(({ deed }) => deed.id)));

  expect(current().worksheet.map(({ name }) => name).sort()).toEqual(["Idle", "Read"]);
  expect(current().deletedByOwnerId.size).toBe(0);
  unmount();
});

it("leaves a player's deed and progress alone when the Common deed is deleted", async () => {
  const { current, deedNamed, progress, unmount } = await groupWithCompletedDeed();
  await act(async () => current().removeDeed(deedNamed("Common")));
  expect(current().worksheet.map(({ name }) => name).sort()).toEqual(["Idle", "Read"]);
  expect(progress()).toEqual({ bestStreak: 1, level: 1 });
  unmount();
});
