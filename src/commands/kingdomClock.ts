import { useMemo, useSyncExternalStore } from "react";
import { useNow } from "@levkobe/c7one-dev";
import { tickMs } from "../rules/rules";

export const isKingdomTestClockOn = import.meta.env.DEV;

const skippedHoursKey = "reward-system:kingdom-skipped-hours";
const listeners = new Set<() => void>();

function skippedHours(): number {
  return isKingdomTestClockOn ? Number(localStorage.getItem(skippedHoursKey) ?? 0) : 0;
}

function subscribeToSkippedHours(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function shiftedByHours(realTime: Date, hours: number): Date {
  return new Date(realTime.getTime() + hours * tickMs);
}

export function skipKingdomHours(hours: number): void {
  localStorage.setItem(skippedHoursKey, String(skippedHours() + hours));
  for (const listener of listeners) listener();
}

export function kingdomNow(): Date {
  return shiftedByHours(new Date(), skippedHours());
}

export function useKingdomNow(refreshStepMs: number): Date {
  const realNow = useNow(refreshStepMs);
  const hours = useSyncExternalStore(subscribeToSkippedHours, skippedHours);
  return useMemo(() => shiftedByHours(realNow, hours), [realNow, hours]);
}
