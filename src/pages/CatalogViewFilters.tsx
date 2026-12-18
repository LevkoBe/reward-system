import type { Side } from "../rules/rules";
import { CatalogFilterSelect } from "./CatalogFilterSelect";
import type { CatalogView } from "./catalogView";
import { ColorBySelect } from "./ColorBySelect";

interface CatalogViewFiltersProps {
  side: Side;
  memberId: string;
  view: CatalogView;
  onViewChange: (view: CatalogView) => void;
  isKindShown?: boolean;
}

export function CatalogViewFilters({ side, memberId, view, onViewChange, isKindShown }: CatalogViewFiltersProps) {
  return (
    <>
      <CatalogFilterSelect side={side} memberId={memberId} view={view} onViewChange={onViewChange} isKindShown={isKindShown} />
      <ColorBySelect colorBy={view.colorBy} onColorByChange={(colorBy) => onViewChange({ ...view, colorBy })} />
    </>
  );
}
