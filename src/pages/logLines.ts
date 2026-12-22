import { dayKeyOf } from "@levkobe/c7one-dev";
import type { LogRow } from "../derived/derived";
import type { LogType } from "../rules/rules";

export interface LogLineLabels {
  nameOf: (memberId: string) => string;
  typeOf: (type: LogType) => string;
  amountOf: (row: LogRow) => string;
  reasonOf: (row: LogRow) => string;
}

function twoDigits(number: number): string {
  return String(number).padStart(2, "0");
}

function timestampOf(at: string): string {
  const date = new Date(at);
  return `${dayKeyOf(date)} ${twoDigits(date.getHours())}:${twoDigits(date.getMinutes())}`;
}

export function logLineOf(row: LogRow, labels: LogLineLabels): string {
  return [
    timestampOf(row.at),
    labels.nameOf(row.memberId),
    labels.typeOf(row.type),
    labels.amountOf(row),
    labels.reasonOf(row),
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
