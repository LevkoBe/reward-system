import { act } from "react";
import { createRoot } from "react-dom/client";
import { C7OneProvider } from "@levkobe/c7one-dev";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { translators } from "../../i18n/i18n";
import { LatestAppGate } from "../LatestAppGate";
import { stubBrowserForReact } from "./mountedInGroup";

function appPage(scriptName: string): string {
  return `<html><head><script type="module" crossorigin src="${import.meta.env.BASE_URL}assets/${scriptName}.js"></script></head></html>`;
}

function publish(respond: () => Promise<Response>): void {
  vi.stubGlobal("fetch", vi.fn(respond));
}

beforeEach(() => {
  stubBrowserForReact();
  document.head.innerHTML = appPage("index-old").match(/<script.*<\/script>/)![0];
});
afterEach(() => {
  document.head.innerHTML = "";
  vi.unstubAllGlobals();
});

async function openedApp() {
  const container = document.createElement("div");
  const root = createRoot(container);
  await act(async () =>
    root.render(
      <C7OneProvider translators={translators}>
        <LatestAppGate>app content</LatestAppGate>
      </C7OneProvider>,
    ),
  );
  return { container, unmount: () => act(() => root.unmount()) };
}

async function returnToTab() {
  await act(async () => {
    window.dispatchEvent(new Event("focus"));
    await new Promise((resolve) => setTimeout(resolve));
  });
}

it("replaces a running app with a reload prompt once a newer one is published", async () => {
  publish(async () => new Response(appPage("index-old")));
  const { container, unmount } = await openedApp();
  await returnToTab();
  expect(container.textContent).toBe("app content");

  publish(async () => new Response(appPage("index-new")));
  await returnToTab();
  expect(container.textContent).not.toContain("app content");
  expect(container.querySelector("button")).not.toBeNull();
  unmount();
});

it.each([
  ["the network is down", async () => Promise.reject(new TypeError("offline"))],
  ["the server fails", async () => new Response(appPage("index-new"), { status: 503 })],
  ["another page answers", async () => new Response("<html>Sign in to Wi-Fi</html>")],
])("keeps the app running when %s", async (_situation, respond) => {
  publish(respond);
  const { container, unmount } = await openedApp();
  await returnToTab();
  expect(container.textContent).toBe("app content");
  unmount();
});
