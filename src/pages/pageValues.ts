import type { Role } from "../rules/rules";

export const pageValues = ["earn", "spend", "admin", "profile", "group", "leaderboard", "log"] as const;
export type PageValue = (typeof pageValues)[number];

export const pageValuesByRole: Record<Role, readonly PageValue[]> = {
  player: ["earn", "spend", "profile", "group", "leaderboard", "log"],
  admin: ["admin", "group", "leaderboard", "log", "profile"],
  npc: ["group", "leaderboard", "log", "profile"],
};
