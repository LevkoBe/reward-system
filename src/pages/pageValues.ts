import type { Role } from "../rules/rules";

export const pageValues = [
  "earn",
  "spend",
  "kingdom",
  "profile",
  "group",
  "leaderboard",
  "stats",
  "log",
  "inbox",
] as const;
export type PageValue = (typeof pageValues)[number];

export const pageValuesByRole: Record<Role, readonly PageValue[]> = {
  player: ["earn", "spend", "kingdom", "profile", "group", "leaderboard", "stats", "log", "inbox"],
  admin: ["group", "leaderboard", "stats", "log", "profile", "inbox"],
  npc: ["group", "leaderboard", "stats", "log", "profile"],
};

export const defaultPageByRole: Record<Role, PageValue> = {
  player: "earn",
  admin: "inbox",
  npc: "group",
};
