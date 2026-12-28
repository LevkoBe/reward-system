import { act } from "react";
import { expect, it } from "vitest";
import { useRows, useTable, type Deed } from "../../data/data";
import { mountedInGroup, startEachTestWithEmptyBrowser } from "../../session/__tests__/mountedInGroup";
import { approvePublication, useAgreedCoinUpdate, useFundedDeeds, useMentorEdit } from "../commands";
import { deedRow } from "./memoryGroup";

function useMentorPage() {
  return {
    deeds: useRows("deeds"),
    fundedDeeds: useFundedDeeds(),
    itemEdits: useRows("itemEdits"),
    deedWriter: useTable("deeds"),
    publicationWriter: useTable("publications"),
    writeAgreedCoin: useAgreedCoinUpdate(),
    afterMentorEdit: useMentorEdit(),
  };
}

async function mountedWithDeedApprovedAtGoldButStoredAsSilver() {
  const mounted = await mountedInGroup(useMentorPage);
  const { current } = mounted;
  await act(async () => {
    const deed = current().deedWriter.insert(deedRow({ ownerId: "ann", stage: "published", revision: 1, origin: "written", payer: "nobody", coin: "gold" }));
    approvePublication({ items: current().deedWriter, publications: current().publicationWriter }, "deeds", deed, { count: 1, coin: "gold" });
    current().deedWriter.update(deed.id, { coin: "silver" });
  });
  await act(async () => current().writeAgreedCoin(current().fundedDeeds[0]));
  const saveAsMentor = (changes: Partial<Deed>) =>
    act(async () => {
      const deedBefore = current().deeds[0];
      current().deedWriter.update(deedBefore.id, changes);
      current().afterMentorEdit("deeds", { ...deedBefore, ...changes }, deedBefore);
    });
  return { ...mounted, saveAsMentor };
}

startEachTestWithEmptyBrowser();

it("keeps the agreed coin and payer when the admin edits another field", async () => {
  const { current, saveAsMentor, unmount } = await mountedWithDeedApprovedAtGoldButStoredAsSilver();
  await saveAsMentor({ name: "Renamed" });
  expect(current().fundedDeeds).toMatchObject([{ name: "Renamed", coin: "gold", payer: "bank", ownerId: "ann" }]);
  expect(current().itemEdits).toMatchObject([{ ownerId: "ann", name: "Renamed" }]);
  unmount();
});

it("pays the coin the admin sets, on the same single row", async () => {
  const { current, saveAsMentor, unmount } = await mountedWithDeedApprovedAtGoldButStoredAsSilver();
  await saveAsMentor({ coin: "silver" });
  expect(current().fundedDeeds).toMatchObject([{ coin: "silver", payer: "bank", ownerId: "ann" }]);
  unmount();
});
