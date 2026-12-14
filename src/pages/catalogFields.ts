import type { Deed, Member } from "../data/data";
import { isMentor, isPublic } from "../derived/derived";
import { useI18n } from "../i18n/i18n";
import type { Side } from "../rules/rules";

export const categoryFields = ["name", "parentId", "icon", "color"] as const;

const generalDeedFields = ["name", "categoryId", "repeat", "coin", "dueOn"] as const;
const advancedDeedFieldsByKind = {
  written: ["examples", "estimate", "sponsoring"],
  store: ["examples", "estimate"],
  bank: ["examples", "estimate", "authorId"],
} as const;

export type DeedFormKind = keyof typeof advancedDeedFieldsByKind;

export function deedFormKindOf(deed: Deed): DeedFormKind {
  return isPublic(deed) ? "bank" : deed.origin;
}

export function newDeedFormKindFor(member: Member): DeedFormKind {
  return isMentor(member) ? "bank" : "written";
}

export function useDeedFields(kind: DeedFormKind) {
  const { t } = useI18n();
  const advancedGroup = { label: t("item.advanced"), type: "fold", items: advancedDeedFieldsByKind[kind] } as const;
  return [...generalDeedFields, advancedGroup] as const;
}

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
