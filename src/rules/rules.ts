export const roles = ["admin", "player", "npc"] as const;
export type Role = (typeof roles)[number];

export const deedKinds = ["habit", "one-time", "scheduled", "backlog"] as const;
export type DeedKind = (typeof deedKinds)[number];

export const periods = ["day", "week", "month"] as const;
export type Period = (typeof periods)[number];

export const levelScales = ["fibonacci", "doubling", "linear"] as const;
export type LevelScale = (typeof levelScales)[number];

export const sides = ["earn", "spend"] as const;
export type Side = (typeof sides)[number];

export const offerKinds = ["gift", "trade", "bet", "loan"] as const;
export const entryTypes = ["earn", "spend", "bonus", "transfer", "adjustment"] as const;
export const verdicts = ["questioned", "rejected", "approved"] as const;

export type AchievementRule =
  | { type: "count"; scope: "all" | "eachDeed" | "eachCategory"; levels: number[] }
  | { type: "countIn"; categoryId: string; levels: number[] }
  | { type: "distinct"; of: "deeds" | "categories"; levels: number[] }
  | { type: "streak"; levels: number[] }
  | { type: "parallelStreaks"; days: number; levels: number[] }
  | { type: "achievements"; levels: number[] }
  | { type: "manual"; levels: number[] };
