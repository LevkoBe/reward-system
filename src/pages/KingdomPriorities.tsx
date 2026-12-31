import { ChevronDown, ChevronUp } from "lucide-react";
import { Box, IconButton, Label, Toggle, Unit } from "@levkobe/c7one-dev";
import { useI18n } from "../i18n/i18n";
import { isProtectedPlaceKind, protectedPlaceKinds, type DutyKind, type Priorities, type ProtectedPlaceKind } from "../rules/rules";

function withNeighboursSwapped<Item>(items: readonly Item[], firstIndex: number): Item[] {
  return [...items.slice(0, firstIndex), items[firstIndex + 1], items[firstIndex], ...items.slice(firstIndex + 2)];
}

interface DutyRowProps {
  duty: DutyKind;
  position: number;
  lastPosition: number;
  isProtected: boolean;
  onMoveUp: () => void;
  onMoveDown: () => void;
  onProtectedChange: (kind: ProtectedPlaceKind, isProtected: boolean) => void;
}

function DutyRow({ duty, position, lastPosition, isProtected, onMoveUp, onMoveDown, onProtectedChange }: DutyRowProps) {
  const { t } = useI18n();
  const name = t(`choice.duty.${duty}`);
  return (
    <Box as="li" flow="row" width="fill" className="c7-align gap-2 text-sm">
      <Unit as="span" className="w-4 text-fg-muted tabular-nums">
        {position}
      </Unit>
      <Unit as="span" className="flex-1">
        {name}
      </Unit>
      {isProtectedPlaceKind(duty) && (
        <Toggle aria-label={t("kingdom.priorities.protect", { place: name })} checked={isProtected} onCheckedChange={(checked) => onProtectedChange(duty, checked)} />
      )}
      <IconButton icon={ChevronUp} label={t("kingdom.priorities.moveUp", { duty: name })} disabled={position === 1} onClick={onMoveUp} />
      <IconButton icon={ChevronDown} label={t("kingdom.priorities.moveDown", { duty: name })} disabled={position === lastPosition} onClick={onMoveDown} />
    </Box>
  );
}

interface KingdomPrioritiesProps {
  priorities: Priorities;
  onPrioritiesChange: (priorities: Priorities) => void;
}

export function KingdomPriorities({ priorities, onPrioritiesChange }: KingdomPrioritiesProps) {
  const { t } = useI18n();
  const { duties, protect, higherCoinFirst } = priorities;
  const swapWithNext = (index: number) => onPrioritiesChange({ ...priorities, duties: withNeighboursSwapped(duties, index) });
  const setProtected = (kind: ProtectedPlaceKind, isProtected: boolean) =>
    onPrioritiesChange({ ...priorities, protect: protectedPlaceKinds.filter((place) => (place === kind ? isProtected : protect.includes(place))) });
  return (
    <Box flow="column" width="fill" className="gap-2">
      <Label>{t("kingdom.priorities")}</Label>
      <Box as="ol" flow="column" width="fill" className="gap-1" aria-label={t("kingdom.priorities")}>
        {duties.map((duty, index) => (
          <DutyRow
            key={duty}
            duty={duty}
            position={index + 1}
            lastPosition={duties.length}
            isProtected={isProtectedPlaceKind(duty) && protect.includes(duty)}
            onMoveUp={() => swapWithNext(index - 1)}
            onMoveDown={() => swapWithNext(index)}
            onProtectedChange={setProtected}
          />
        ))}
      </Box>
      <Toggle label={t("kingdom.priorities.higherCoinFirst")} checked={higherCoinFirst} onCheckedChange={(checked) => onPrioritiesChange({ ...priorities, higherCoinFirst: checked })} />
    </Box>
  );
}
