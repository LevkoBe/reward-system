import { act } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useDataStatus, useTable } from "../../data/data";
import { mountedInGroup, stubBrowserForReact } from "../../session/__tests__/mountedInGroup";
import { useDeviceStatus } from "../../session/deviceData";
import { useGroups } from "../../session/session";
import { defaultCatalogView } from "../catalogView";
import { defaultCatalogFilters, filtersOverDefaults, useRememberedFilters } from "../useRememberedFilters";

function useProbe(memberId: string) {
  const [filters, setFilters] = useRememberedFilters("earn", memberId, defaultCatalogFilters);
  const { groups, addGroup } = useGroups();
  const categories = useTable("categories");
  const isReady = [useDataStatus(), useDeviceStatus()].every((status) => status === "ready");
  return { filters, setFilters, groups, addGroup, categories, isReady };
}

let unmount = () => {};

async function openedApp(memberId: string) {
  const mounted = await mountedInGroup(() => useProbe(memberId));
  unmount = mounted.unmount;
  await vi.waitFor(() => expect(mounted.current().isReady).toBe(true));
  return mounted.current;
}

function storedText(): string {
  return JSON.stringify({ ...localStorage });
}

async function reopenedApp(memberId: string) {
  await vi.waitFor(() => expect(storedText()).toContain("filtersByMemberId"));
  unmount();
  return openedApp(memberId);
}

describe("remembered filters", () => {
  beforeEach(() => {
    stubBrowserForReact();
    localStorage.clear();
  });
  afterEach(() => {
    unmount();
    vi.unstubAllGlobals();
  });

  it("come back after the page is reopened, for the player who set them only, and forget a deleted category", async () => {
    const app = await openedApp("ann");
    let categoryId = "";
    await act(async () => {
      app().addGroup({ name: "Home", kind: "local", storageKey: "test:group" });
      categoryId = app().categories.insert({ name: "Chores", side: "earn", order: 0 } as never).id;
    });
    const view = { ...defaultCatalogView, shown: [], categoryIds: [categoryId] };
    await act(async () => app().setFilters({ view }));

    await vi.waitFor(() => expect(storedText()).toContain("Chores"));
    const reopened = await reopenedApp("ann");
    expect(reopened().filters.view).toEqual(view);
    await act(async () => reopened().categories.remove(categoryId));
    expect(reopened().filters.view.categoryIds).toEqual([]);

    const bobs = await reopenedApp("bob");
    expect(bobs().filters).toEqual(defaultCatalogFilters);
  });

  it("take a default for anything that wasn't stored", () => {
    const stored = { view: { shown: [] } } as unknown as typeof defaultCatalogFilters;
    expect(filtersOverDefaults(stored, defaultCatalogFilters).view).toEqual({ ...defaultCatalogView, shown: [] });
  });
});
