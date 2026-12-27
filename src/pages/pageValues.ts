import type { Role } from "../rules/rules";

export const pageValues = [
  "earn",
  "spend",
  "kingdom",
  "profile",
  "group",
  "stats",
  "log",
  "inbox",
] as const;
export type PageValue = (typeof pageValues)[number];

export const pageValuesByRole: Record<Role, readonly PageValue[]> = {
  player: ["earn", "spend", "kingdom", "profile", "group", "stats", "log", "inbox"],
  admin: ["inbox", "earn", "spend", "group", "stats", "log", "profile"],
  npc: ["group", "stats", "log", "profile"],
};

export const defaultPageByRole: Record<Role, PageValue> = {
  player: "earn",
  admin: "inbox",
  npc: "group",
};
