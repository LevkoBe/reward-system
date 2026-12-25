import type { ReactNode } from "react";
import { Dices, Eraser, Hammer, Shield, Swords } from "lucide-react";
import { Body, Box, Button, SegmentedControl } from "@levkobe/c7one-dev";
import { useI18n } from "../i18n/i18n";
import type { BuildingKind } from "../rules/rules";

export type KingdomTool = "targets" | BuildingKind;

const kingdomTools: readonly KingdomTool[] = ["targets", "road", "structure"];

interface KingdomToolbarProps {
  needsHome: boolean;
  hasLostHome: boolean;
  tool: KingdomTool;
  hasDraft: boolean;
  canMarch: boolean;
  onToolSelect: (tool: KingdomTool) => void;
  onRandomHome: () => void;
  onMarch: () => void;
  onHold: () => void;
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
  const { tool, hasDraft, canMarch, onToolSelect, onMarch, onHold, onBuild, onClearDraft, strategyButton, previewButton } = props;
  if (props.needsHome) return <HomeToolbar {...props} />;
  const toolItems = kingdomTools.map((value) => ({ value, label: t(`kingdom.mode.${value}`) }));
  const isBuilding = tool !== "targets";
  return (
    <Box flow="row" width="fill" className={toolbarClassName}>
      <SegmentedControl aria-label={t("kingdom.mode")} items={toolItems} value={tool} onSelect={(value) => onToolSelect(value as KingdomTool)} />
      <Body className="text-sm text-fg-muted max-sm:hidden">{t(isBuilding ? "kingdom.buildHint" : "kingdom.planHint")}</Body>
      {isBuilding ? (
        <Button size="sm" disabled={!hasDraft} icon={Hammer} onClick={onBuild}>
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
      {!isBuilding && strategyButton}
      {!isBuilding && previewButton}
    </Box>
  );
}
