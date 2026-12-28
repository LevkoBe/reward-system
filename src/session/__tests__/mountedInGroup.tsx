import { act, type ComponentType, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { C7OneProvider } from "@levkobe/c7one-dev";
import { LocalSource } from "@levkobe/c7one-dev/data";
import { afterEach, beforeEach, vi } from "vitest";
import { GroupDataProvider } from "../../data/data";
import { DeviceDataProvider } from "../deviceData";

export function stubBrowserForReact(): void {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.stubGlobal("matchMedia", () => ({ matches: false, addEventListener: () => {}, removeEventListener: () => {} }));
}

export function startEachTestWithEmptyBrowser(): void {
  beforeEach(() => {
    stubBrowserForReact();
    localStorage.clear();
  });
  afterEach(() => vi.unstubAllGlobals());
}

function EmptyContent(): ReactNode {
  return null;
}

export async function mountedInGroup<Value>(useValue: () => Value, Content: ComponentType = EmptyContent) {
  const latest: { value?: Value } = {};
  function ValueReader(): ReactNode {
    latest.value = useValue();
    return null;
  }
  const container = document.createElement("div");
  const root = createRoot(container);
  await act(async () =>
    root.render(
      <C7OneProvider>
        <DeviceDataProvider source={new LocalSource("test:device")}>
          <GroupDataProvider source={new LocalSource("test:group")}>
            <ValueReader />
            <Content />
          </GroupDataProvider>
        </DeviceDataProvider>
      </C7OneProvider>,
    ),
  );
  return { current: () => latest.value!, container, unmount: () => act(() => root.unmount()) };
}
