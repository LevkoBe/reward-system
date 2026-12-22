import type { CatalogItemQuery } from "../derived/derived";
import type { ColorBy, DeedKind } from "../rules/rules";

export const showOptions = ["done", "steps"] as const;
export type ShowOption = (typeof showOptions)[number];

export interface CatalogView extends CatalogItemQuery {
  kinds: readonly DeedKind[];
  shown: readonly ShowOption[];
  colorBy: ColorBy;
}

export const defaultCatalogView: CatalogView = { kinds: [], shown: ["done"], categoryIds: [], tags: [], colorBy: "category" };
