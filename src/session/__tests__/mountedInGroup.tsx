import { act, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { C7OneProvider } from "@levkobe/c7one-dev";
import { LocalSource } from "@levkobe/c7one-dev/data";
import { vi } from "vitest";
import { GroupDataProvider } from "../../data/data";
import { DeviceDataProvider } from "../deviceData";

export function stubBrowserForReact(): void {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.stubGlobal("matchMedia", () => ({ matches: false, addEventListener: () => {}, removeEventListener: () => {} }));
}

export async function mountedInGroup<Value>(useValue: () => Value) {
  const latest: { value?: Value } = {};
  function ValueReader(): ReactNode {
    latest.value = useValue();
    return null;
  }
  const root = createRoot(document.createElement("div"));
  await act(async () =>
    root.render(
      <C7OneProvider>
        <DeviceDataProvider source={new LocalSource("test:device")}>
          <GroupDataProvider source={new LocalSource("test:group")}>
            <ValueReader />
          </GroupDataProvider>
        </DeviceDataProvider>
      </C7OneProvider>,
    ),
  );
  return { current: () => latest.value!, unmount: () => act(() => root.unmount()) };
}
