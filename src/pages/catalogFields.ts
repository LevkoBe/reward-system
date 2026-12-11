import type { Side } from "../rules/rules";

export const categoryFields = ["name", "parentId", "icon", "color"] as const;
export const playerDeedFields = [
  "name",
  "categoryId",
  "repeat",
  "dueOn",
  ["goal", "limit"],
] as const;
export const mentorDeedFields = [...playerDeedFields, "coin"] as const;
export const playerRewardFields = [
  "name",
  "categoryId",
  "gateAchievementId",
  "gateLevel",
  "limit",
] as const;
export const mentorRewardFields = [...playerRewardFields, ["cost", "coin"]] as const;

export const itemTableBySide = {
  earn: "deeds",
  spend: "rewards",
} as const satisfies Record<Side, string>;
export type CatalogItemTable = (typeof itemTableBySide)[Side];
export type CatalogTable = "categories" | CatalogItemTable;
