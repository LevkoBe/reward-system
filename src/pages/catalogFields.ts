import type { Deed, Member } from "../data/data";
import { isDraftDeed, isMentor, isPublic } from "../derived/derived";
import { useI18n } from "../i18n/i18n";
import type { Side } from "../rules/rules";

export const categoryFields = ["name", "parentId", "icon", "color"] as const;

const deedFieldsByKind = {
  draft: { payment: [], advanced: ["examples", "steps", "tags", "estimate"] },
  written: { payment: ["coin", "requestedPayer"], advanced: ["examples", "steps", "tags", "estimate"] },
  store: { payment: ["coin"], advanced: ["examples", "steps", "tags", "estimate"] },
  bank: { payment: ["coin"], advanced: ["examples", "steps", "tags", "estimate", "authorId"] },
} as const;

export type DeedFormKind = keyof typeof deedFieldsByKind;

export function deedFormKindOf(deed: Deed, member: Member): DeedFormKind {
  if (isPublic(deed)) return "bank";
  if (isMentor(member)) return "store";
  return isDraftDeed(deed) ? "draft" : deed.origin;
}

export function newDeedFormKindFor(member: Member): DeedFormKind {
  return isMentor(member) ? "bank" : "draft";
}

export function useDeedFields(kind: DeedFormKind) {
  const { t } = useI18n();
  const { payment, advanced } = deedFieldsByKind[kind];
  return ["name", "categoryId", "repeat", "schedule", ...payment, "dueOn", { label: t("item.advanced"), type: "fold", items: advanced }] as const;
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
