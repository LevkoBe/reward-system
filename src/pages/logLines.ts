import { dayKeyOf } from "@levkobe/c7one-dev";
import type { LedgerEntry } from "../data/data";

export interface LogLineLabels {
  nameOf: (memberId: string) => string;
  typeOf: (type: LedgerEntry["type"]) => string;
  amountOf: (entry: LedgerEntry) => string;
}

function twoDigits(number: number): string {
  return String(number).padStart(2, "0");
}

function timestampOf(at: string): string {
  const date = new Date(at);
  return `${dayKeyOf(date)} ${twoDigits(date.getHours())}:${twoDigits(date.getMinutes())}`;
}

export function logLineOf(entry: LedgerEntry, labels: LogLineLabels): string {
  const sign = entry.amount > 0 ? "+" : "";
  const counterpart = entry.counterpartId ? `→ ${labels.nameOf(entry.counterpartId)}` : "";
  return [
    timestampOf(entry.at),
    labels.nameOf(entry.memberId),
    labels.typeOf(entry.type),
    `${sign}${labels.amountOf(entry)}`,
    counterpart,
    entry.note ?? "",
  ]
    .filter((part) => part !== "")
    .join("  ");
}

export interface LineMatcher {
  isValid: boolean;
  matches: (line: string) => boolean;
}

function regexMatcherOf(query: string): LineMatcher {
  try {
    const pattern = new RegExp(query, "i");
    return { isValid: true, matches: (line) => pattern.test(line) };
  } catch {
    return { isValid: false, matches: () => false };
  }
}

export function lineMatcherOf(query: string, isRegex: boolean): LineMatcher {
  if (isRegex) return regexMatcherOf(query);
  const lowerQuery = query.toLowerCase();
  return { isValid: true, matches: (line) => line.toLowerCase().includes(lowerQuery) };
}
