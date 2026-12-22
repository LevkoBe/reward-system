import type { Deed, ItemEdit, LedgerEntry, Submission } from "../data/data";
import type { LogType, Price } from "../rules/rules";
import { priceOfEntry } from "./balance";
import type { DeedPriceLookup, EarnRecords } from "./EarnRecords";
import { byAt, groupedBy, rowById } from "./rowMath";
import type { SubmissionLine } from "./submissionLines";

export interface LogRow {
  id: string;
  at: string;
  memberId: string;
  type: LogType;
  prices: Price[];
  counterpartId?: string;
  note?: string;
  lines: SubmissionLine[];
}

export interface LogSources {
  ledger: readonly LedgerEntry[];
  itemEdits: readonly ItemEdit[];
  submissions: readonly Submission[];
  deeds: readonly Deed[];
  earnRecords: EarnRecords;
  priceOfDeed: DeedPriceLookup;
}

function rowOfEntries(entries: readonly LedgerEntry[], lines: SubmissionLine[]): LogRow {
  const [{ id, at, memberId, type, counterpartId, note }] = entries;
  return { id, at, memberId, type, prices: entries.map(priceOfEntry), counterpartId, note, lines };
}

function earnRowsOf(earnEntries: readonly LedgerEntry[], linesOfRequest: (requestId: string) => SubmissionLine[]): LogRow[] {
  const entriesByRequestId = groupedBy(earnEntries, (entry) => entry.requestId ?? entry.id);
  return [...entriesByRequestId].map(([requestId, entries]) => rowOfEntries(entries, linesOfRequest(requestId)));
}

function editRowOf({ id, at, ownerId, name }: ItemEdit): LogRow {
  return { id, at, memberId: ownerId, type: "edit", prices: [], note: name, lines: [] };
}

export function logRowsOf({ ledger, itemEdits, submissions, deeds, earnRecords, priceOfDeed }: LogSources): LogRow[] {
  const submissionById = rowById(submissions);
  const deedById = rowById(deeds);
  const linesOfRequest = (requestId: string) => {
    const submission = submissionById.get(requestId);
    return submission ? earnRecords.linesOf(submission, deedById, priceOfDeed) : [];
  };
  const isEarn = (entry: LedgerEntry) => entry.type === "earn";
  const rows = [
    ...earnRowsOf(ledger.filter(isEarn), linesOfRequest),
    ...ledger.filter((entry) => !isEarn(entry)).map((entry) => rowOfEntries([entry], [])),
    ...itemEdits.map(editRowOf),
  ];
  return rows.sort(byAt).reverse();
}
