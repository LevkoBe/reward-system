import type { CatalogItemQuery } from "../derived/derived";
import type { ColorBy, DeedKind } from "../rules/rules";

export interface CatalogView extends CatalogItemQuery {
  kinds: readonly DeedKind[];
  colorBy: ColorBy;
}

export const defaultCatalogView: CatalogView = { kinds: [], categoryIds: [], tags: [], colorBy: "category" };
