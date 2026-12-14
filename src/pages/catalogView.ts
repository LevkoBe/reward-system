import type { CatalogItemQuery } from "../derived/derived";
import type { ColorBy } from "../rules/rules";

export interface CatalogView extends CatalogItemQuery {
  colorBy: ColorBy;
}

export const defaultCatalogView: CatalogView = { categoryIds: [], tags: [], colorBy: "category" };
