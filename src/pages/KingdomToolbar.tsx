import type { ReactNode } from "react";
import { CornerRightUp, Dices, Eraser, Hammer, Shield, Swords } from "lucide-react";
import { Body, Box, Button, SegmentedControl } from "@levkobe/c7one-dev";
import { useI18n } from "../i18n/i18n";
import { highestCoinFirst, type BuildingKind, type CoinKind } from "../rules/rules";

export type KingdomTool = "targets" | BuildingKind;

const kingdomTools: readonly KingdomTool[] = ["targets", "road", "structure"];

interface KingdomToolbarProps {
  needsHome: boolean;
  hasLostHome: boolean;
  tool: KingdomTool;
  hasDraft: boolean;
  canMarch: boolean;
  chosenCoin: CoinKind | undefined;
  hasOwnOrders: boolean;
  onToolSelect: (tool: KingdomTool) => void;
  onRandomHome: () => void;
  onMarch: () => void;
  onHold: () => void;
  onFollowSuperiors: () => void;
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

function useToolbarHint({ tool, chosenCoin }: Pick<KingdomToolbarProps, "tool" | "chosenCoin">): string {
  const { t } = useI18n();
  if (tool !== "targets") return t("kingdom.buildHint");
  return chosenCoin ? t("kingdom.chosenCoin", { coin: t(`choice.coin.${chosenCoin}`) }) : t("kingdom.chooseCoin");
}

export function KingdomToolbar(props: KingdomToolbarProps) {
  const { t } = useI18n();
  const { tool, hasDraft, canMarch, chosenCoin, hasOwnOrders, onToolSelect, onMarch, onHold, onFollowSuperiors, onBuild, onClearDraft, strategyButton, previewButton } = props;
  const hint = useToolbarHint(props);
  if (props.needsHome) return <HomeToolbar {...props} />;
  const toolItems = kingdomTools.map((value) => ({ value, label: t(`kingdom.mode.${value}`) }));
  const canFollowSuperiors = hasOwnOrders && chosenCoin !== highestCoinFirst[0];
  const isBuilding = tool !== "targets";
  return (
    <Box flow="row" width="fill" className={toolbarClassName}>
      <SegmentedControl aria-label={t("kingdom.mode")} items={toolItems} value={tool} onSelect={(value) => onToolSelect(value as KingdomTool)} />
      <Body className="text-sm text-fg-muted">{hint}</Body>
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
        <Button variant="secondary" size="sm" disabled={!chosenCoin} icon={Shield} onClick={onHold}>
          {t("kingdom.hold")}
        </Button>
      )}
      {!isBuilding && canFollowSuperiors && (
        <Button variant="secondary" size="sm" icon={CornerRightUp} onClick={onFollowSuperiors}>
          {t("kingdom.followSuperiors")}
        </Button>
      )}
      {!isBuilding && strategyButton}
      {!isBuilding && previewButton}
    </Box>
  );
}
