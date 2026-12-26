import { act } from "react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { useDataStatus, useRows, useTable } from "../../data/data";
import { mountedInGroup, stubBrowserForReact } from "../../session/__tests__/mountedInGroup";
import { useAutoSubmit } from "../commands";

const ann = "ann";
const lateEvening = new Date(2026, 0, 14, 23, 30);
const hourMs = 3_600_000;

function useAppOfAnn() {
  useAutoSubmit(ann);
  return { status: useDataStatus(), claims: useTable("claims"), submissions: useRows("submissions") };
}

beforeEach(() => {
  stubBrowserForReact();
  localStorage.clear();
  vi.useFakeTimers({ now: lateEvening, toFake: ["Date", "setTimeout", "clearTimeout"] });
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

it("submits the day once midnight passes while the app stays open, dated the day of the deeds", async () => {
  const { current, unmount } = await mountedInGroup(useAppOfAnn);
  expect(current().status).toBe("ready");
  await act(async () => {
    current().claims.insert({ memberId: ann, deedId: "deed", sign: 1, cause: "step", at: lateEvening.toISOString() });
  });
  expect(current().submissions).toEqual([]);
  await act(async () => vi.advanceTimersByTime(hourMs));
  expect(current().submissions.map(({ memberId, at }) => [memberId, new Date(at).getDate()])).toEqual([[ann, lateEvening.getDate()]]);
  unmount();
});
