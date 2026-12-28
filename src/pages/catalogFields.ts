import type { Deed, Member } from "../data/data";
import { isDraftDeed, isMentor } from "../derived/derived";
import { useI18n } from "../i18n/i18n";
import type { Side } from "../rules/rules";

export const categoryFields = ["name", "parentId", "icon", "color"] as const;

const advancedDeedFields = ["examples", "steps", "tags", "estimate"] as const;

const paymentFieldsByKind = {
  draft: [],
  written: ["coin", "requestedPayer"],
  store: ["coin"],
} as const;

export type DeedFormKind = keyof typeof paymentFieldsByKind;

export function deedFormKindOf(deed: Deed, member: Member): DeedFormKind {
  if (isMentor(member)) return "store";
  return isDraftDeed(deed) ? "draft" : deed.origin;
}

export function newDeedFormKindFor(member: Member): DeedFormKind {
  return isMentor(member) ? "store" : "draft";
}

export function useDeedFields(kind: DeedFormKind) {
  const { t } = useI18n();
  return ["name", "categoryId", "repeat", "schedule", ...paymentFieldsByKind[kind], "dueOn", { label: t("item.advanced"), type: "fold", items: advancedDeedFields }] as const;
}

export const rewardFields = [
  "name",
  "examples",
  "categoryId",
  "tags",
  "gateAchievementId",
  "gateLevel",
  ["cost", "coin"],
  "priceCap",
] as const;

export const itemTableBySide = {
  earn: "deeds",
  spend: "rewards",
} as const satisfies Record<Side, string>;
export type CatalogItemTable = (typeof itemTableBySide)[Side];
export type CatalogTable = "categories" | CatalogItemTable;
