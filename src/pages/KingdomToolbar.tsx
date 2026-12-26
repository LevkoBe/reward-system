import type { ReactNode } from "react";
import { Castle, Dices, Eraser, Hammer, Route, Shield, Swords, Target, Undo2, Users, type LucideIcon } from "lucide-react";
import { Body, Box, Button, SegmentedControl } from "@levkobe/c7one-dev";
import { useI18n } from "../i18n/i18n";
import { buildingKinds, type BuildingKind } from "../rules/rules";

const kingdomTools = ["warriors", "targets", ...buildingKinds] as const;
export type KingdomTool = (typeof kingdomTools)[number];

const iconByTool: Record<KingdomTool, LucideIcon> = { warriors: Users, targets: Target, road: Route, structure: Castle };

export function isBuildingTool(tool: KingdomTool): tool is BuildingKind {
  return (buildingKinds as readonly KingdomTool[]).includes(tool);
}

interface KingdomToolbarProps {
  needsHome: boolean;
  hasLostHome: boolean;
  tool: KingdomTool;
  hasDraft: boolean;
  canMarch: boolean;
  canRejoinTheRest: boolean;
  onToolSelect: (tool: KingdomTool) => void;
  onRandomHome: () => void;
  onMarch: () => void;
  onHold: () => void;
  onRejoinTheRest: () => void;
  onBuild: () => void;
  onClearDraft: () => void;
  strategyButton: ReactNode;
  previewButton: ReactNode;
}

const toolbarClassName = "c7-align flex-wrap gap-3 px-4 py-2 sm:px-6";

function HomeToolbar({ hasLostHome, onRandomHome }: Pick<KingdomToolbarProps, "hasLostHome" | "onRandomHome">) {
  const { t } = useI18n();
  return (
    <Box flow="row" width="fill" className={toolbarClassName}>
      <Body>{t(hasLostHome ? "kingdom.homeLost" : "kingdom.chooseHome")}</Body>
      <Button variant="secondary" size="sm" icon={Dices} onClick={onRandomHome}>
        {t("kingdom.randomHome")}
      </Button>
    </Box>
  );
}

export function KingdomToolbar(props: KingdomToolbarProps) {
  const { t } = useI18n();
  const { tool, hasDraft, canMarch, canRejoinTheRest, onToolSelect, onMarch, onHold, onRejoinTheRest, onBuild, onClearDraft, strategyButton, previewButton } = props;
  if (props.needsHome) return <HomeToolbar {...props} />;
  const toolItems = kingdomTools.map((value) => ({ value, label: t(`kingdom.mode.${value}`), icon: iconByTool[value] }));
  const isBuilding = isBuildingTool(tool);
  return (
    <Box flow="row" width="fill" className={toolbarClassName}>
      <SegmentedControl iconsOnly aria-label={t("kingdom.mode")} items={toolItems} value={tool} onSelect={(value) => onToolSelect(value as KingdomTool)} />
      {isBuilding ? (
        <Button size="sm" disabled={!hasDraft} icon={Hammer} title={t("kingdom.buildHint")} onClick={onBuild}>
          {t("kingdom.build")}
        </Button>
      ) : (
        <Button size="sm" disabled={!canMarch} icon={Swords} onClick={onMarch}>
          {t("kingdom.march")}
        </Button>
      )}
      <Button variant="secondary" size="sm" disabled={!hasDraft} icon={Eraser} onClick={onClearDraft}>
        {t("kingdom.clearDraft")}
      </Button>
      {!isBuilding && (
        <Button variant="secondary" size="sm" icon={Shield} onClick={onHold}>
          {t("kingdom.hold")}
        </Button>
      )}
      {!isBuilding && canRejoinTheRest && (
        <Button variant="secondary" size="sm" icon={Undo2} onClick={onRejoinTheRest}>
          {t("kingdom.rejoinTheRest")}
        </Button>
      )}
      {!isBuilding && strategyButton}
      {!isBuilding && previewButton}
    </Box>
  );
}
