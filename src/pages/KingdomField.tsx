import { useMemo, useState, type ReactNode } from "react";
import { Box, cn, useIsMobile } from "@levkobe/c7one-dev";
import { CellGrid } from "@levkobe/c7one-dev/drawing";
import type { KingdomCommands } from "../commands/commands";
import type { KingdomMap } from "../derived/derived";
import { useI18n } from "../i18n/i18n";
import { KingdomLeaderboard } from "./KingdomLeaderboard";
import { KingdomStrategyDialog } from "./KingdomStrategyDialog";
import { isBuildingTool, KingdomToolbar, type KingdomTool } from "./KingdomToolbar";
import { MarchPreviewButton } from "./MarchPreviewButton";
import { useKingdomView } from "./useKingdomView";
import { useMarchPreview } from "./useMarchPreview";
import { useMarchStrategy } from "./useMarchStrategy";

const noDraftSquares: readonly number[] = [];
const maxPreviewChangeSeconds = 0.8;

interface KingdomFieldProps {
  map: KingdomMap;
  lastSeenMap?: KingdomMap;
  memberId: string;
  commands: KingdomCommands;
  isPlayable: boolean;
  toolbarClock?: ReactNode;
  currentTime: () => Date;
}

export function KingdomField({ map, lastSeenMap, memberId, commands, isPlayable, toolbarClock, currentTime }: KingdomFieldProps) {
  const { t } = useI18n();
  const isMobile = useIsMobile();
  const fieldHeight = isMobile ? "content" : "fill";
  const marchStrategy = useMarchStrategy(map, memberId);
  const [tool, setTool] = useState<KingdomTool>("targets");
  const [draftSquares, setDraftSquares] = useState<readonly number[]>(noDraftSquares);
  const lastSeenView = useKingdomView(lastSeenMap, memberId);
  const needsHome = map.needsHome(memberId);
  const { chosenCoin, troop, plan, strategy, isChanged: isStrategyChanged } = marchStrategy;
  const hasDraft = draftSquares.length > 0;
  const isBuilding = isBuildingTool(tool);
  const canMarch = hasDraft || (plan !== undefined && plan.targets.length > 0);
  const hasUnsentOrder = !isBuilding && canMarch && (hasDraft || isStrategyChanged);
  const unsentOrder = useMemo(
    () => (hasUnsentOrder ? { troop, targets: draftSquares, strategy } : undefined),
    [hasUnsentOrder, troop, draftSquares, strategy],
  );
  const preview = useMarchPreview(map, memberId, unsentOrder, currentTime);
  const shownMap = preview.shownMap ?? map;
  const draft = useMemo(() => ({ troop: isBuilding ? undefined : troop, squares: draftSquares }), [isBuilding, troop, draftSquares]);
  const view = useKingdomView(shownMap, memberId, draft);

  const clearDraft = () => setDraftSquares(noDraftSquares);
  const addDraftSquares = (squares: readonly number[]) => setDraftSquares((drafts) => [...new Set([...drafts, ...squares])]);
  const toggleWarriorsOn = (square: number) => {
    const soldier = shownMap.soldierOn(square);
    if (soldier?.memberId === memberId) marchStrategy.toggleCoin(soldier.coin);
  };
  const onStroke = (squares: readonly number[]) => {
    if (!isPlayable) return;
    if (needsHome) commands.settleHome(squares[0]);
    else if (tool === "warriors") toggleWarriorsOn(squares[0]);
    else addDraftSquares(squares);
  };
  const selectTool = (nextTool: KingdomTool) => {
    setTool(nextTool);
    if (!isBuilding && !isBuildingTool(nextTool)) return;
    clearDraft();
    preview.stop();
  };
  const march = () => {
    if (commands.march({ troop, targets: draftSquares, strategy })) clearDraft();
  };
  const hold = () => {
    if (commands.hold({ troop, strategy })) clearDraft();
  };
  const build = () => {
    if (isBuildingTool(tool) && commands.build(draftSquares, tool)) clearDraft();
  };

  return (
    <Box flow="column" width="fill" height={fieldHeight}>
      {isPlayable && (
        <KingdomToolbar
          needsHome={needsHome}
          hasLostHome={needsHome && map.homeOf(memberId) !== undefined}
          tool={tool}
          hasDraft={hasDraft}
          canMarch={canMarch}
          canRejoinTheRest={chosenCoin !== undefined && plan !== undefined}
          onToolSelect={selectTool}
          onRandomHome={() => commands.settleHome()}
          onMarch={march}
          onHold={hold}
          onRejoinTheRest={() => chosenCoin && commands.rejoinTheRest(chosenCoin)}
          onBuild={build}
          onClearDraft={clearDraft}
          clock={toolbarClock}
          strategyButton={
            <KingdomStrategyDialog
              disabled={isBuilding}
              strategy={strategy}
              onStrategyChange={marchStrategy.changeStrategy}
            />
          }
          previewButton={
            <MarchPreviewButton hour={preview.hour} disabled={isBuilding || map.squaresOf(memberId).length === 0} onToggle={preview.toggle} />
          }
        />
      )}
      <Box flow={isMobile ? "column" : "row"} width="fill" height={fieldHeight}>
        <CellGrid
          columns={map.board.side}
          items={view.items}
          pieces={view.pieces}
          animateFrom={lastSeenView}
          maxChangeSeconds={preview.shownMap && maxPreviewChangeSeconds}
          onStroke={onStroke}
          height={fieldHeight}
          aria-label={t("kingdom.map")}
          className={cn("p-4", isMobile && "aspect-square shrink-0 p-2")}
        />
        <KingdomLeaderboard map={map} />
      </Box>
    </Box>
  );
}
