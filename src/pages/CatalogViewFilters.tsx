import type { Side } from "../rules/rules";
import type { CatalogView } from "./catalogView";
import { CategoryMultiSelect } from "./CategorySelect";
import { ColorBySelect } from "./ColorBySelect";
import { TagMultiSelect } from "./TagMultiSelect";

interface CatalogViewFiltersProps {
  side: Side;
  memberId: string;
  view: CatalogView;
  onViewChange: (view: CatalogView) => void;
}

export function CatalogViewFilters({ side, memberId, view, onViewChange }: CatalogViewFiltersProps) {
  return (
    <>
      <CategoryMultiSelect side={side} values={view.categoryIds} onValuesChange={(categoryIds) => onViewChange({ ...view, categoryIds })} />
      <TagMultiSelect side={side} memberId={memberId} values={view.tags} onValuesChange={(tags) => onViewChange({ ...view, tags })} />
      <ColorBySelect colorBy={view.colorBy} onColorByChange={(colorBy) => onViewChange({ ...view, colorBy })} />
    </>
  );
}
