import type { ReactNode } from "react";
import { Castle, Dices, Eraser, Hammer, Route, Shield, Swords, Target, Undo2, Users, type LucideIcon } from "lucide-react";
import { Body, Box, Button, SegmentedControl, useIsMobile } from "@levkobe/c7one-dev";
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
  clock: ReactNode;
  leaveFullscreenButton: ReactNode;
  strategyButton: ReactNode;
  playbackButtons: ReactNode;
}

const toolbarClassName = "c7-align flex-wrap gap-3 px-4 py-2 sm:px-6";

type HomeToolbarProps = Pick<KingdomToolbarProps, "clock" | "playbackButtons" | "leaveFullscreenButton" | "hasLostHome" | "onRandomHome">;

function HomeToolbar({ clock, playbackButtons, leaveFullscreenButton, hasLostHome, onRandomHome }: HomeToolbarProps) {
  const { t } = useI18n();
  return (
    <Box flow="row" width="fill" className={toolbarClassName}>
      {clock}
      <Body>{t(hasLostHome ? "kingdom.homeLost" : "kingdom.chooseHome")}</Body>
      <Button variant="secondary" size="sm" icon={Dices} onClick={onRandomHome}>
        {t("kingdom.randomHome")}
      </Button>
      {hasLostHome && playbackButtons}
      {leaveFullscreenButton}
    </Box>
  );
}

function ToolSwitch({ tool, onToolSelect }: Pick<KingdomToolbarProps, "tool" | "onToolSelect">) {
  const { t } = useI18n();
  const toolItems = kingdomTools.map((value) => ({ value, label: t(`kingdom.mode.${value}`), icon: iconByTool[value] }));
  return (
    <SegmentedControl iconsOnly aria-label={t("kingdom.mode")} items={toolItems} value={tool} onSelect={(value) => onToolSelect(value as KingdomTool)} />
  );
}

function DraftButtons({ tool, hasDraft, canMarch, onMarch, onBuild, onClearDraft }: KingdomToolbarProps) {
  const { t } = useI18n();
  return (
    <>
      {isBuildingTool(tool) ? (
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
    </>
  );
}

function StandingOrderButtons({ tool, canRejoinTheRest, onHold, onRejoinTheRest }: KingdomToolbarProps) {
  const { t } = useI18n();
  const isBuilding = isBuildingTool(tool);
  return (
    <>
      <Button variant="secondary" size="sm" disabled={isBuilding} icon={Shield} onClick={onHold}>
        {t("kingdom.hold")}
      </Button>
      {canRejoinTheRest && (
        <Button variant="secondary" size="sm" disabled={isBuilding} icon={Undo2} onClick={onRejoinTheRest}>
          {t("kingdom.rejoinTheRest")}
        </Button>
      )}
    </>
  );
}

export function KingdomToolbar(props: KingdomToolbarProps) {
  const isMobile = useIsMobile();
  const { needsHome, clock, leaveFullscreenButton, strategyButton, playbackButtons } = props;
  if (needsHome) return <HomeToolbar {...props} />;
  if (isMobile)
    return (
      <Box flow="row" width="fill" className={toolbarClassName}>
        {clock}
        {playbackButtons}
        {strategyButton}
        <StandingOrderButtons {...props} />
        <ToolSwitch {...props} />
        <DraftButtons {...props} />
        {leaveFullscreenButton}
      </Box>
    );
  return (
    <Box flow="row" width="fill" className={toolbarClassName}>
      <ToolSwitch {...props} />
      <DraftButtons {...props} />
      <StandingOrderButtons {...props} />
      {strategyButton}
      {playbackButtons}
      {clock}
      {leaveFullscreenButton}
    </Box>
  );
}
