import {
  createContext,
  useCallback,
  useContext,
  useSyncExternalStore,
} from "react";
import { LocalSource, type Source } from "@levkobe/c7one-dev/data";
import { SheetsSource } from "@levkobe/c7one-dev/data-sheets";
import { schema } from "../data/data";
import type { GroupKind } from "./deviceData";

const googleClientId: string | undefined = import.meta.env
  .VITE_GOOGLE_CLIENT_ID;

export const canShareGroups = googleClientId !== undefined;

export interface GroupPlace {
  kind: GroupKind;
  storageKey: string;
  sheetId?: string;
}

const sourceByKind: Record<GroupKind, (place: GroupPlace) => Source> = {
  local: ({ storageKey }) => new LocalSource(storageKey),
  shared: ({ sheetId }) =>
    new SheetsSource({ clientId: googleClientId ?? "", sheetId, schema }),
};

const forgetByKind: Record<GroupKind, (place: GroupPlace) => void> = {
  local: ({ storageKey }) => new LocalSource(storageKey).clear(),
  shared: () => undefined,
};

export function sourceOf(place: GroupPlace): Source {
  return sourceByKind[place.kind](place);
}

export function forgetGroupData(place: GroupPlace): void {
  forgetByKind[place.kind](place);
}

export const SheetsSourceContext = createContext<SheetsSource | undefined>(
  undefined,
);

export function useSheetsSource(): SheetsSource | undefined {
  return useContext(SheetsSourceContext);
}

function watchNothing(): () => void {
  return () => undefined;
}

export function useSignedInEmail(): string | undefined {
  const source = useSheetsSource();
  const subscribe = useCallback(
    (onChange: () => void) =>
      source ? source.watchConnection(onChange) : watchNothing(),
    [source],
  );
  return useSyncExternalStore(subscribe, () => source?.email);
}

export function joinLinkOf(sheetId: string): string {
  return `${location.origin}${location.pathname}#/join/${sheetId}`;
}
