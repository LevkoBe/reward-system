import type { Side } from "../rules/rules";

export const categoryFields = ["name", "parentId", "icon", "color"] as const;
export const deedFields = [
  "name",
  "examples",
  "categoryId",
  "repeat",
  "dueOn",
  "coin",
] as const;
export const rewardFields = [
  "name",
  "examples",
  "categoryId",
  "gateAchievementId",
  "gateLevel",
  ["cost", "coin"],
] as const;

export const itemTableBySide = {
  earn: "deeds",
  spend: "rewards",
} as const satisfies Record<Side, string>;
export type CatalogItemTable = (typeof itemTableBySide)[Side];
export type CatalogTable = "categories" | CatalogItemTable;
