import type { Side } from "../rules/rules";

export const categoryFields = ["name", "parentId", "icon", "color"] as const;
export const deedFields = [
  "name",
  "categoryId",
  "repeat",
  "dueOn",
  ["goal", "limit"],
  "coin",
] as const;
export const rewardFields = [
  "name",
  "categoryId",
  "gateAchievementId",
  "gateLevel",
  "limit",
  ["cost", "coin"],
] as const;

export const itemTableBySide = {
  earn: "deeds",
  spend: "rewards",
} as const satisfies Record<Side, string>;
export type CatalogItemTable = (typeof itemTableBySide)[Side];
export type CatalogTable = "categories" | CatalogItemTable;
