import type { Role } from "../rules/rules";

export const pageValues = [
  "earn",
  "spend",
  "kingdom",
  "mentor",
  "profile",
  "group",
  "leaderboard",
  "stats",
  "log",
] as const;
export type PageValue = (typeof pageValues)[number];

export const pageValuesByRole: Record<Role, readonly PageValue[]> = {
  player: ["earn", "spend", "kingdom", "profile", "group", "leaderboard", "stats", "log"],
  admin: ["mentor", "group", "leaderboard", "stats", "log", "profile"],
  npc: ["group", "leaderboard", "stats", "log", "profile"],
};
