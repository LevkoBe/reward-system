import { act } from "react";
import { SheetsSource } from "@levkobe/c7one-dev/data-sheets";
import { expect, it, vi } from "vitest";
import { schema, useDataStatus, useTable } from "../../data/data";
import { SheetsSourceContext } from "../../session/groupSource";
import { mountedInGroup, startEachTestWithEmptyBrowser } from "../../session/__tests__/mountedInGroup";
import { StorageTab } from "../StorageTab";

startEachTestWithEmptyBrowser();

const useProbe = () => ({ status: useDataStatus(), members: useTable("members") });

function meterTexts(container: HTMLElement): string[] {
  return [...container.querySelectorAll("li")].map(({ textContent }) => textContent ?? "");
}

it("warns the admin of a local group when this browser's storage is nearly full", async () => {
  localStorage.setItem("other", "x".repeat(4_700_000));
  const { container, current, unmount } = await mountedInGroup(useProbe, StorageTab);
  await vi.waitFor(() => expect(current().status).toBe("ready"));
  expect(container.querySelector("[role=status]")!.textContent).toMatch(/^Close to a limit: Small storage/);
  expect(meterTexts(container)[0]).toContain("4.7 MB of 5 MB");
  expect(container.textContent).not.toContain("spreadsheet");
  unmount();
});

it("shows the limits of the spreadsheet in a shared group, and counts its records", async () => {
  const source = new SheetsSource({ clientId: "client", schema });
  function SharedStorageTab() {
    if (useDataStatus() !== "ready") return null;
    return (
      <SheetsSourceContext.Provider value={source}>
        <StorageTab />
      </SheetsSourceContext.Provider>
    );
  }
  const earlierVisit = await mountedInGroup(useProbe);
  await vi.waitFor(() => expect(earlierVisit.current().status).toBe("ready"));
  await act(async () => void earlierVisit.current().members.insert({ name: "Ann", role: "player" }));
  earlierVisit.unmount();

  const { container, current, unmount } = await mountedInGroup(useProbe, SharedStorageTab);
  await vi.waitFor(() => expect(current().status).toBe("ready"));
  await vi.waitFor(() => expect(meterTexts(container)).toContainEqual(expect.stringMatching(/^storage\.records1/)));
  expect(meterTexts(container)).toContainEqual(expect.stringMatching(/^Cells in the spreadsheet0 of 10,000,000/));
  expect(container.textContent).not.toContain("Small storage");
  unmount();
});
