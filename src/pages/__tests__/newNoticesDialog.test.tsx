import { act } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { now } from "../../commands/commands";
import { useDataStatus, useTable, type Member } from "../../data/data";
import { mountedInGroup, stubBrowserForReact } from "../../session/__tests__/mountedInGroup";
import { useDeviceStatus } from "../../session/deviceData";
import { useGroups } from "../../session/session";
import { NewNoticesDialog } from "../NewNoticesDialog";
import { NewRewardsDialog } from "../NewRewardsDialog";

const ann = { id: "ann", name: "Ann", role: "player" } as Member;

function DialogsOfAnn() {
  return (
    <>
      <NewRewardsDialog memberId={ann.id} />
      <NewNoticesDialog viewer={ann} />
    </>
  );
}

function useProbe() {
  const { addGroup } = useGroups();
  const announcements = useTable("announcements");
  const ledger = useTable("ledger");
  const isReady = [useDataStatus(), useDeviceStatus()].every((status) => status === "ready");
  return { addGroup, announcements, ledger, isReady };
}

let unmount = () => {};

async function openedApp() {
  const mounted = await mountedInGroup(useProbe, DialogsOfAnn);
  unmount = mounted.unmount;
  await vi.waitFor(() => expect(mounted.current().isReady).toBe(true));
  return mounted.current;
}

function shownText(): string {
  return [...document.querySelectorAll('[role="dialog"]')].map(({ textContent }) => textContent).join("\n");
}

async function press(buttonName: string) {
  const button = [...document.querySelectorAll("button")].find(({ textContent }) => textContent === buttonName);
  await act(async () => button!.click());
}

describe("new announcements", () => {
  beforeEach(() => {
    stubBrowserForReact();
    localStorage.clear();
  });
  afterEach(() => {
    unmount();
    vi.unstubAllGlobals();
  });

  it("wait for the new rewards, then show once, also after the app is reopened", async () => {
    const app = await openedApp();
    await act(async () => {
      app().addGroup({ name: "Home", kind: "local", storageKey: "test:group" });
    });
    const inAMinute = new Date(Date.now() + 60_000).toISOString();
    await act(async () => {
      app().announcements.insert({ memberId: "bob", text: "Movie night", at: now() });
      app().ledger.insert({ memberId: ann.id, type: "bonus", amount: 1, coin: "gold", at: inAMinute });
    });
    await vi.waitFor(() => expect(shownText()).not.toContain("Movie night"));
    expect(shownText()).toContain("rewards.title");
    await press("rewards.collect");
    await vi.waitFor(() => expect(shownText()).toContain("Movie night"));
    await press("announcements.close");
    await vi.waitFor(() => expect(shownText()).toBe(""));

    await vi.waitFor(() => expect(JSON.stringify({ ...localStorage })).toContain("seenNoticeIdsByMemberId"));
    unmount();
    const reopened = await openedApp();
    expect(shownText()).toBe("");
    await act(async () => {
      reopened().announcements.insert({ memberId: "bob", text: "Pizza", at: now() });
    });
    expect(shownText()).toContain("Pizza");
    expect(shownText()).not.toContain("Movie night");
  });
});
