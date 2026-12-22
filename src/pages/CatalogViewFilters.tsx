import type { Side } from "../rules/rules";
import { CatalogFilterSelect, type OptionalFacet } from "./CatalogFilterSelect";
import type { CatalogView } from "./catalogView";
import { ColorBySelect } from "./ColorBySelect";

interface CatalogViewFiltersProps {
  side: Side;
  memberId: string;
  view: CatalogView;
  onViewChange: (view: CatalogView) => void;
  optionalFacets?: readonly OptionalFacet[];
}

export function CatalogViewFilters({ side, memberId, view, onViewChange, optionalFacets }: CatalogViewFiltersProps) {
  return (
    <>
      <CatalogFilterSelect side={side} memberId={memberId} view={view} onViewChange={onViewChange} optionalFacets={optionalFacets} />
      <ColorBySelect colorBy={view.colorBy} onColorByChange={(colorBy) => onViewChange({ ...view, colorBy })} />
    </>
  );
}
