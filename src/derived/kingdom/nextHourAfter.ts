import { tickMs } from "../../rules/rules";

export function nextHourAfter(timeMs: number): number {
  return Math.floor(timeMs / tickMs) + 1;
}
