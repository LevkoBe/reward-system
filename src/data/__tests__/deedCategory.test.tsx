import { act } from "react";
import { beforeEach, expect, it, vi } from "vitest";
import { deedRow } from "../../commands/__tests__/memoryGroup";
import { mountedInGroup, startEachTestWithEmptyBrowser } from "../../session/__tests__/mountedInGroup";
import { RecordEditForm, useRows, useTable } from "../data";

function useDeedsAndCategories() {
  return { deeds: useRows("deeds"), deedWriter: useTable("deeds"), categoryWriter: useTable("categories") };
}

function FirstDeedForm() {
  const [deed] = useRows("deeds");
  return deed ? <RecordEditForm table="deeds" id={deed.id} fields={["name", "categoryId"]} onSaved={() => {}} /> : null;
}

startEachTestWithEmptyBrowser();
beforeEach(() => {
  vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
});

it("keeps the category of a deed when saving it, even one the form doesn't offer", async () => {
  const { current, container, unmount } = await mountedInGroup(useDeedsAndCategories, FirstDeedForm);
  document.body.append(container);
  await act(async () => {
    const categoryOfBob = current().categoryWriter.insert({ name: "Bob's own", side: "earn", order: 0, ownerId: "bob" } as never);
    current().deedWriter.insert(deedRow({ name: "Deed of Ann", ownerId: "ann", categoryId: categoryOfBob.id }));
  });
  const categoryIdBefore = current().deeds[0].categoryId;
  const nameInput = container.querySelector<HTMLInputElement>("input[name=name]")!;
  await act(async () => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(nameInput, "Renamed");
    nameInput.dispatchEvent(new Event("input", { bubbles: true }));
  });
  await act(async () => container.querySelector("form")!.requestSubmit());
  expect(current().deeds).toMatchObject([{ name: "Renamed", categoryId: categoryIdBefore }]);
  unmount();
  container.remove();
});
