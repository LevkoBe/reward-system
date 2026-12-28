import { act } from "react";
import { expect, it } from "vitest";
import { useHistory, useRows, useTable } from "../../data/data";
import { mountedInGroup, startEachTestWithEmptyBrowser } from "../../session/__tests__/mountedInGroup";
import { useDuplicateRemoval } from "../commands";
import { deedRow, storeDeedRow } from "./memoryGroup";

function useDuplicatesPage() {
  return { deeds: useRows("deeds"), writer: useTable("deeds"), removeDuplicates: useDuplicateRemoval(), history: useHistory() };
}

startEachTestWithEmptyBrowser();

it("removes the picked Common deeds in one step that undo brings back, and never a player's deed", async () => {
  const { current, unmount } = await mountedInGroup(useDuplicatesPage);
  await act(async () => {
    current().writer.insert(storeDeedRow({ name: "Kept" }));
    current().writer.insert(storeDeedRow({ name: "First copy" }));
    current().writer.insert(storeDeedRow({ name: "Second copy" }));
    current().writer.insert(deedRow({ name: "Player's", ownerId: "ann" }));
  });
  const deedsBefore = current().deeds;
  const everyIdButKept = new Set(deedsBefore.filter(({ name }) => name !== "Kept").map(({ id }) => id));

  await act(async () => current().removeDuplicates(everyIdButKept));
  expect(current().deeds.map(({ name }) => name)).toEqual(["Kept", "Player's"]);

  await act(async () => current().history.undo());
  const byName = (left: { name: string }, right: { name: string }) => left.name.localeCompare(right.name);
  expect([...current().deeds].sort(byName)).toEqual([...deedsBefore].sort(byName));
  unmount();
});
